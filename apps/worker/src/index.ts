import { Job, Worker, WorkerOptions } from "bullmq";
import {
  ProcessedPayment,
  connectToDatabase,
  QueueName,
  PaymentProcessor,
} from "@repo/shared/src";
import IORedis from "ioredis";
import "dotenv/config";
import { PaymentProcessorIntegrationError } from "./errors/paymentProcessorIntegrationError";
import { Db } from "mongodb";

interface PaymentProcessorRequestBody {
  correlationId: string;
  amount: number;
  requestedAt: string;
}

const connection = new IORedis({
  maxRetriesPerRequest: null,
});
const workerOptions: WorkerOptions = {
  concurrency: 50,
  connection,
};

const worker = new Worker(
  QueueName.PAYMENTS,
  async (job: Job) => {
    try {
      const { PROCESSOR_DEFAULT_URL, PROCESSOR_FALLBACK_URL } = process.env;

      if (!PROCESSOR_DEFAULT_URL || !PROCESSOR_FALLBACK_URL)
        throw new Error(
          "Missing PROCESSOR_DEFAULT_URL or PROCESSOR_FALLBACK_URL environment variables.",
        );

      const body: PaymentProcessorRequestBody = {
        correlationId: job.data.correlationId,
        amount: job.data.amount,
        requestedAt: new Date().toISOString(),
      };

      console.log(body);

      const response = await fetch(`${PROCESSOR_DEFAULT_URL}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        // TODO: Depending o the response status code, switch to fallback
        console.log(response);
        throw new PaymentProcessorIntegrationError(response);
      }

      const processedPayment: ProcessedPayment = {
        amount: job.data.amount,
        processedBy: PaymentProcessor.DEFAULT_PAYMENT_PROCESSOR,
        processedDate: new Date(),
      };

      const database: Db = await connectToDatabase();
      database.collection("processedPayments").insertOne(processedPayment);
    } catch (error: unknown) {
      if (error instanceof PaymentProcessorIntegrationError) throw error;

      console.log(error);
      throw error;
    }
  },
  workerOptions,
);

worker.on("ready", () => {
  console.log("Worker is ready to process jobs.");
});

worker.on("completed", (job: Job) => {
  console.log(`Job [${job.id}] was processed.`);
});

worker.on("failed", (job?: Job) => {
  if (!job) {
    console.log("A job failed but it wasn't possible to retrieve its object.");
    return;
  }

  if (job.attemptsMade < 3) return;

  // TODO: this should be a queue event so I don't need to use the magic number above
  console.log(
    `Job [id: ${job.id}] failed in all attempts [jobData: ${JSON.stringify(job.data)}]`,
  );
});
