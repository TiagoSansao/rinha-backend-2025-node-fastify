import { Job, Worker, WorkerOptions } from "bullmq";
import {
  ProcessedPayment,
  connectToDatabase,
  QueueName,
  PaymentProcessor,
  getEnvList,
  getEnv,
} from "@repo/shared";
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
  host: getEnv("REDIS_HOST"),
  port: Number(getEnv("REDIS_PORT")),
});
const workerOptions: WorkerOptions = {
  concurrency: 5,
  connection,
};

const [PROCESSOR_DEFAULT_URL, PROCESSOR_FALLBACK_URL] = getEnvList([
  "PROCESSOR_DEFAULT_URL",
  "PROCESSOR_FALLBACK_URL",
]);

let shouldUseFallbackProcessor: boolean = false;

const worker = new Worker(
  QueueName.PAYMENTS,
  async (job: Job) => {
    try {
      const body: PaymentProcessorRequestBody = {
        correlationId: job.data.correlationId,
        amount: job.data.amount,
        requestedAt: new Date().toISOString(),
      };

      const currentProcessorUrl = shouldUseFallbackProcessor
        ? PROCESSOR_FALLBACK_URL
        : PROCESSOR_DEFAULT_URL;

      const response = await fetch(`${currentProcessorUrl}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        shouldUseFallbackProcessor = !shouldUseFallbackProcessor;

        console.log(
          `An error happened while consuming the ${shouldUseFallbackProcessor ? "Fallback" : "Default"} processor, switching to the alternative.`,
        );

        throw new PaymentProcessorIntegrationError(response);
      }

      const processedPayment: ProcessedPayment = {
        amount: job.data.amount,
        processedBy: PaymentProcessor.DEFAULT_PAYMENT_PROCESSOR,
        processedDate: new Date(),
      };

      const database: Db = await connectToDatabase();
      database.collection("processedPayments").insertOne(processedPayment);

      console.log(
        `Processed payment [id: ${job.data.correlationId}] by ${shouldUseFallbackProcessor ? "Fallback" : "Default"} processor.`,
      );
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
