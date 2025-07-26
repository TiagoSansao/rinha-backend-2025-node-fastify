import { Job, Worker, WorkerOptions } from "bullmq";
import { QueueName } from "@repo/shared/src/types/queueName.enum";
import IORedis from "ioredis";
import "dotenv/config";
import { PaymentProcessorIntegrationError } from "./errors/paymentProcessorIntegrationError";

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
      throw new PaymentProcessorIntegrationError(response);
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
