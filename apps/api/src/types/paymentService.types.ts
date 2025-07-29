import { PaymentProcessor } from "@repo/shared/src";
import { ObjectId } from "mongodb";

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

interface MatchStage {
  $match: {
    processedBy: PaymentProcessor;
    processedDate?: {
      $gte?: Date;
      $lt?: Date;
    };
  };
}

interface GroupStage {
  $group: {
    _id: ObjectId | null;
    totalAmount: { $sum: string };
    totalEntries: { $sum: number };
  };
}

export {
  ProcessedDateQueryCriteria,
  ProcessedPaymentInfoByProcessor,
  ProcessedPaymentInfo,
  MatchStage,
  GroupStage,
};
