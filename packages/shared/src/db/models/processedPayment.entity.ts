import { PaymentProcessor } from "../../types/paymentProcessor.enum";
import { ObjectId } from "mongodb";

class ProcessedPayment {
  constructor(
    public amount: number,
    public processedDate: Date,
    public processedBy: PaymentProcessor,
    public id?: ObjectId,
  ) {}
}

export { ProcessedPayment };
