class PaymentProcessorIntegrationError extends Error {
  constructor(response: Response) {
    const message = `HTTP Error ${response.status} received while requesting to ${response.url}`;
    super(message);
  }
}

export { PaymentProcessorIntegrationError };
