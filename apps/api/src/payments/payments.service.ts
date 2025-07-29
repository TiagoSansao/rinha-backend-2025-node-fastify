import { Queue } from "bullmq";
import {
  PaymentProcessor,
  QueueName,
  connectToDatabase,
} from "@repo/shared/src";
import { Db } from "mongodb";

interface ProcessedDateQueryCriteria {
  fromDate?: Date;
  toDate?: Date;
}

interface ProcessedPaymentInfoByProcessor {
  totalAmount: number;
  totalRequests: number;
}

interface ProcessedPaymentInfo {
  default: ProcessedPaymentInfoByProcessor;
  fallback: ProcessedPaymentInfoByProcessor;
}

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

async function getProcessedPaymentsInfo(
  processedDateQueryCriteria: ProcessedDateQueryCriteria,
): Promise<ProcessedPaymentInfo> {
  const processedByDefaultProcessor: Promise<ProcessedPaymentInfoByProcessor> =
    queryProcessedPaymentInfoByProcessor(
      processedDateQueryCriteria,
      PaymentProcessor.DEFAULT_PAYMENT_PROCESSOR,
    );

  const processedByFallbackProcessor: Promise<ProcessedPaymentInfoByProcessor> =
    queryProcessedPaymentInfoByProcessor(
      processedDateQueryCriteria,
      PaymentProcessor.FALLBACK_PAYMENT_PROCESSOR,
    );

  const processedPaymentInfoList = await Promise.all([
    processedByDefaultProcessor,
    processedByFallbackProcessor,
  ]);

  const processedPaymentInfo: ProcessedPaymentInfo = {
    default: processedPaymentInfoList[0],
    fallback: processedPaymentInfoList[1],
  };

  return processedPaymentInfo;
}

async function queryProcessedPaymentInfoByProcessor(
  processedDateQueryCriteria: ProcessedDateQueryCriteria,
  paymentProcessor: PaymentProcessor,
): Promise<ProcessedPaymentInfoByProcessor> {
  const db: Db = await connectToDatabase();

  const pipeline = [
    {
      $match: {
        processedBy: paymentProcessor,
      },
    },
    {
      $group: {
        _id: null,
        totalAmount: { $sum: "$amount" },
        totalEntries: { $sum: 1 },
      },
    },
  ];

  if (
    processedDateQueryCriteria.fromDate ||
    processedDateQueryCriteria.toDate
  ) {
    pipeline[0].$match.processedDate = {};

    if (processedDateQueryCriteria.fromDate)
      pipeline[0].$match.processedDate.$gte =
        processedDateQueryCriteria.fromDate;
    if (processedDateQueryCriteria.toDate)
      pipeline[0].$match.processedDate.$lt = processedDateQueryCriteria.toDate;
  }

  let queryResponse = db.collection("processedPayments").aggregate(pipeline);

  queryResponse = await queryResponse.toArray();

  const processedPaymentInfo: ProcessedPaymentInfoByProcessor = {
    totalAmount: queryResponse[0] ? queryResponse[0].totalAmount : 0,
    totalRequests: queryResponse[0] ? queryResponse[0].totalEntries : 0,
  };

  return processedPaymentInfo;
}

export {
  enqueuePayment,
  getProcessedPaymentsInfo,
  ProcessedDateQueryCriteria,
  ProcessedPaymentInfo,
};
