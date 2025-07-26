import { Queue } from "bullmq";
import { QueueName } from "@repo/shared/src/types/queueName.enum";

const queue = new Queue(QueueName.PAYMENTS);

async function enqueuePayment(
  correlationId: string,
  amount: number,
): Promise<void> {
  const jobData = {
    correlationId,
    amount,
  };

  await queue.add("payment-job", jobData, { attempts: 3 });

  return;
}

export { enqueuePayment };
