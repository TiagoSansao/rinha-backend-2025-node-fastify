import { Queue } from "bullmq";
import {
  PaymentProcessor,
  QueueName,
  connectToDatabase,
  getEnv,
} from "@repo/shared";
import { Db, Document } from "mongodb";
import {
  GroupStage,
  MatchStage,
  ProcessedDateQueryCriteria,
  ProcessedPaymentInfo,
  ProcessedPaymentInfoByProcessor,
} from "../types/paymentService.types";

const queue = new Queue(QueueName.PAYMENTS, {
  connection: {
    host: getEnv("REDIS_HOST"),
    port: Number(getEnv("REDIS_PORT")),
  },
});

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

  const pipeline: (MatchStage | GroupStage)[] = [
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
    const matchStage: MatchStage = pipeline[0] as MatchStage;
    matchStage.$match.processedDate = {};

    if (processedDateQueryCriteria.fromDate)
      matchStage.$match.processedDate.$gte =
        processedDateQueryCriteria.fromDate;
    if (processedDateQueryCriteria.toDate)
      matchStage.$match.processedDate.$lt = processedDateQueryCriteria.toDate;
  }

  const queryResponseAggregationCursor = db
    .collection("processedPayments")
    .aggregate(pipeline);

  const queryResponseArray: Document[] =
    await queryResponseAggregationCursor.toArray();

  const processedPaymentInfo: ProcessedPaymentInfoByProcessor = {
    totalAmount: queryResponseArray[0] ? queryResponseArray[0].totalAmount : 0,
    totalRequests: queryResponseArray[0]
      ? queryResponseArray[0].totalEntries
      : 0,
  };

  return processedPaymentInfo;
}

export {
  enqueuePayment,
  getProcessedPaymentsInfo,
  ProcessedDateQueryCriteria,
  ProcessedPaymentInfo,
};
