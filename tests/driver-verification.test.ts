import { describe, it, expect, beforeEach } from "vitest";
import { noneCV, someCV, tupleCV, uintCV, principalCV, stringUtf8CV, bufferCV, boolCV, listCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_ALREADY_VERIFIED = 101;
const ERR_INVALID_SIGNATURE = 102;
const ERR_INVALID_LICENSE_HASH = 103;
const ERR_VERIFIER_NOT_FOUND = 104;
const ERR_INVALID_TIMESTAMP = 105;
const ERR_DRIVER_NOT_FOUND = 106;
const ERR_INVALID_STATUS = 107;
const ERR_UPDATE_NOT_ALLOWED = 108;
const ERR_INVALID_VERIFIER = 109;
const ERR_MAX_VERIFIERS_EXCEEDED = 110;

interface Verification {
  isVerified: boolean;
  verifier: string;
  timestamp: number;
  licenseHash: Buffer;
  status: string;
}

interface Request {
  licenseHash: Buffer;
  requestTimestamp: number;
  verifier: string;
}

interface State {
  contractOwner: string;
  trustedVerifiers: string[];
  verifierCount: number;
  maxVerifiers: number;
  driverVerifications: Map<string, Verification>;
  verificationRequests: Map<string, Request>;
}

class DriverVerificationMock {
  state: State = {
    contractOwner: "ST1TEST",
    trustedVerifiers: ["ST1TEST"],
    verifierCount: 1,
    maxVerifiers: 10,
    driverVerifications: new Map(),
    verificationRequests: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";

  reset() {
    this.state = {
      contractOwner: "ST1TEST",
      trustedVerifiers: ["ST1TEST"],
      verifierCount: 1,
      maxVerifiers: 10,
      driverVerifications: new Map(),
      verificationRequests: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
  }

  getDriverVerification(driverId: string): Verification | null {
    return this.state.driverVerifications.get(driverId) || null;
  }

  getVerificationRequest(driverId: string): Request | null {
    return this.state.verificationRequests.get(driverId) || null;
  }

  getTrustedVerifiers(): string[] {
    return this.state.trustedVerifiers;
  }

  getVerifierCount(): { ok: boolean; value: number } {
    return { ok: true, value: this.state.verifierCount };
  }

  isVerifier(verifier: string): { ok: boolean; value: boolean } {
    return { ok: true, value: this.state.trustedVerifiers.includes(verifier) };
  }

  addTrustedVerifier(verifier: string): { ok: boolean; value: number } {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.verifierCount >= this.state.maxVerifiers) return { ok: false, value: ERR_MAX_VERIFIERS_EXCEEDED };
    if (this.state.trustedVerifiers.includes(verifier)) return { ok: false, value: ERR_INVALID_VERIFIER };
    this.state.trustedVerifiers.push(verifier);
    this.state.verifierCount++;
    return { ok: true, value: 0 };
  }

  removeTrustedVerifier(verifier: string): { ok: boolean; value: number } {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.state.trustedVerifiers.includes(verifier)) return { ok: false, value: ERR_VERIFIER_NOT_FOUND };
    this.state.trustedVerifiers = this.state.trustedVerifiers.filter(v => v !== verifier);
    this.state.verifierCount--;
    return { ok: true, value: 0 };
  }

  requestVerification(licenseHash: Buffer, verifier: string): { ok: boolean; value: number } {
    if (licenseHash.length === 0) return { ok: false, value: ERR_INVALID_LICENSE_HASH };
    if (!this.state.trustedVerifiers.includes(verifier)) return { ok: false, value: ERR_INVALID_VERIFIER };
    if (this.state.driverVerifications.has(this.caller)) return { ok: false, value: ERR_ALREADY_VERIFIED };
    this.state.verificationRequests.set(this.caller, { licenseHash, requestTimestamp: this.blockHeight, verifier });
    return { ok: true, value: 0 };
  }

  verifyDriver(driverId: string, signature: Buffer, licenseHash: Buffer): { ok: boolean; value: number } {
    if (!this.state.trustedVerifiers.includes(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const request = this.state.verificationRequests.get(driverId);
    if (!request) return { ok: false, value: ERR_DRIVER_NOT_FOUND };
    if (!licenseHash.equals(request.licenseHash)) return { ok: false, value: ERR_INVALID_LICENSE_HASH };
    if (!signature.equals(licenseHash)) return { ok: false, value: ERR_INVALID_SIGNATURE };
    this.state.driverVerifications.set(driverId, {
      isVerified: true,
      verifier: this.caller,
      timestamp: this.blockHeight,
      licenseHash,
      status: "active",
    });
    this.state.verificationRequests.delete(driverId);
    return { ok: true, value: 0 };
  }

  updateDriverStatus(driverId: string, status: string): { ok: boolean; value: number } {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const verification = this.state.driverVerifications.get(driverId);
    if (!verification) return { ok: false, value: ERR_DRIVER_NOT_FOUND };
    if (!["active", "suspended"].includes(status)) return { ok: false, value: ERR_INVALID_STATUS };
    this.state.driverVerifications.set(driverId, { ...verification, status, timestamp: this.blockHeight });
    return { ok: true, value: 0 };
  }

  setMaxVerifiers(newMax: number): { ok: boolean; value: number } {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newMax <= this.state.verifierCount) return { ok: false, value: ERR_MAX_VERIFIERS_EXCEEDED };
    this.state.maxVerifiers = newMax;
    return { ok: true, value: 0 };
  }
}

describe("DriverVerification", () => {
  let contract: DriverVerificationMock;
  const licenseHash = Buffer.from("a".repeat(64), "hex");
  const signature = Buffer.from("a".repeat(130), "hex");

  beforeEach(() => {
    contract = new DriverVerificationMock();
    contract.reset();
  });

  it("adds trusted verifier successfully", () => {
    const result = contract.addTrustedVerifier("ST2TEST");
    expect(result.ok).toBe(true);
    expect(contract.getTrustedVerifiers()).toContain("ST2TEST");
    expect(contract.getVerifierCount().value).toBe(2);
  });

  it("rejects adding verifier by non-owner", () => {
    contract.caller = "ST2FAKE";
    const result = contract.addTrustedVerifier("ST3TEST");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("removes trusted verifier successfully", () => {
    contract.addTrustedVerifier("ST2TEST");
    const result = contract.removeTrustedVerifier("ST2TEST");
    expect(result.ok).toBe(true);
    expect(contract.getTrustedVerifiers()).not.toContain("ST2TEST");
    expect(contract.getVerifierCount().value).toBe(1);
  });

  it("rejects removing non-existent verifier", () => {
    const result = contract.removeTrustedVerifier("ST3TEST");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VERIFIER_NOT_FOUND);
  });

  it("requests verification successfully", () => {
    const result = contract.requestVerification(licenseHash, "ST1TEST");
    expect(result.ok).toBe(true);
    const request = contract.getVerificationRequest("ST1TEST");
    expect(request?.licenseHash).toEqual(licenseHash);
    expect(request?.verifier).toBe("ST1TEST");
  });

  it("rejects verification request with invalid verifier", () => {
    const result = contract.requestVerification(licenseHash, "ST3FAKE");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_VERIFIER);
  });

  it("rejects verification with invalid signature", () => {
    contract.requestVerification(licenseHash, "ST1TEST");
    const result = contract.verifyDriver("ST1TEST", Buffer.from("b".repeat(130), "hex"), licenseHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SIGNATURE);
  });

  it("rejects status update by non-owner", () => {
    contract.caller = "ST2FAKE";
    const result = contract.updateDriverStatus("ST1TEST", "suspended");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets max verifiers successfully", () => {
    const result = contract.setMaxVerifiers(20);
    expect(result.ok).toBe(true);
    expect(contract.state.maxVerifiers).toBe(20);
  });
});