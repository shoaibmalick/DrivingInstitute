import bcrypt from "bcryptjs";
import { customerService } from "@/server/services/customerService";
import type { SignupInput } from "../schema/customer.schema";

export class CustomerEmailTakenError extends Error {
  constructor() {
    super("An account with that email already exists.");
    this.name = "CustomerEmailTakenError";
  }
}

export async function signUpCustomer(input: SignupInput) {
  const existing = await customerService.findByEmail(input.email);
  if (existing) {
    throw new CustomerEmailTakenError();
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  return customerService.createCustomer({
    name: input.name,
    email: input.email,
    passwordHash,
  });
}
