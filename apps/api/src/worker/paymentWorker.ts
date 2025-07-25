import { Job, Worker, WorkerOptions } from "bullmq";
import { QueueName } from "../shared/queueName.enum";
import IORedis from "ioredis";

interface PaymentProcessorRequestBody {
  correlationId: string;
  amount: number;
  requestedAt: string;
}

const connection = new IORedis();
const workerOptions: WorkerOptions = {
  concurrency: 50,
  connection,
};

// TODO: Consider putting the worker in a different module. So the API won't suffer from heavy processing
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
        requestedAt: new Date().toUTCString(),
      };

      const response = await fetch(PROCESSOR_DEFAULT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (error: unknown) {}
  },
  workerOptions,
);
