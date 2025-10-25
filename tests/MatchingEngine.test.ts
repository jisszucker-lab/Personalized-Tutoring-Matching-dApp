import { describe, it, expect, beforeEach } from "vitest";
import { ClarityValue, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_SUBJECT = 101;
const ERR_INVALID_RATING = 102;
const ERR_INVALID_PRICE = 103;
const ERR_INVALID_AVAILABILITY = 104;
const ERR_INVALID_LEVEL = 115;
const ERR_INVALID_LOCATION = 116;
const ERR_INVALID_LANGUAGE = 117;
const ERR_INVALID_TIMEZONE = 118;
const ERR_INVALID_DURATION = 119;
const ERR_INVALID_STATUS = 111;
const ERR_SELF_MATCH = 123;
const ERR_ALREADY_PROPOSED = 124;
const ERR_PROPOSAL_EXPIRED = 125;
const ERR_MATCH_NOT_FOUND = 107;
const ERR_MAX_PROPOSALS_EXCEEDED = 112;

interface Match {
  student: string;
  tutor: string;
  subject: string;
  level: number;
  price: number;
  duration: number;
  timestamp: number;
  status: number;
  location: string;
  language: string;
  timezone: string;
  availability: number[];
}

interface Proposal {
  matchId: number;
  proposedAt: number;
  expiresAt: number;
}

interface SearchFilters {
  minRating: number;
  maxPrice: number;
  subjects: string[];
  levels: number[];
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class MatchingEngineMock {
  state: {
    nextMatchId: number;
    maxMatches: number;
    proposalExpiry: number;
    registryContract: string;
    verificationContract: string;
    matches: Map<number, Match>;
    proposals: Map<string, Proposal>;
    tutorMatches: Map<string, number[]>;
    studentMatches: Map<string, number[]>;
    searchFilters: Map<string, SearchFilters>;
  } = {
    nextMatchId: 0,
    maxMatches: 10000,
    proposalExpiry: 144,
    registryContract: "SP000000000000000000002Q6VF78",
    verificationContract: "SP000000000000000000002Q6VF78",
    matches: new Map(),
    proposals: new Map(),
    tutorMatches: new Map(),
    studentMatches: new Map(),
    searchFilters: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1STUDENT";
  registeredUsers: Set<string> = new Set(["ST1STUDENT", "ST2TUTOR"]);
  verifiedTutors: Set<string> = new Set(["ST2TUTOR"]);

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextMatchId: 0,
      maxMatches: 10000,
      proposalExpiry: 144,
      registryContract: "SP000000000000000000002Q6VF78",
      verificationContract: "SP000000000000000000002Q6VF78",
      matches: new Map(),
      proposals: new Map(),
      tutorMatches: new Map(),
      studentMatches: new Map(),
      searchFilters: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1STUDENT";
    this.registeredUsers = new Set(["ST1STUDENT", "ST2TUTOR"]);
    this.verifiedTutors = new Set(["ST2TUTOR"]);
  }

  isRegistered(user: string): Result<boolean> {
    return { ok: true, value: this.registeredUsers.has(user) };
  }

  isVerifiedTutor(tutor: string): Result<boolean> {
    return { ok: true, value: this.verifiedTutors.has(tutor) };
  }

  setProposalExpiry(expiry: number): Result<boolean> {
    if (this.caller !== "contract-caller") return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (expiry <= 0) return { ok: false, value: ERR_INVALID_RATING };
    this.state.proposalExpiry = expiry;
    return { ok: true, value: true };
  }

  proposeMatch(
    tutor: string,
    subject: string,
    level: number,
    price: number,
    duration: number,
    location: string,
    language: string,
    timezone: string,
    availability: number[]
  ): Result<number> {
    const student = this.caller;
    if (student === tutor) return { ok: false, value: ERR_SELF_MATCH };
    if (!this.registeredUsers.has(student)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.registeredUsers.has(tutor)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.verifiedTutors.has(tutor)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!subject || subject.length > 50) return { ok: false, value: ERR_INVALID_SUBJECT };
    if (level < 1 || level > 10) return { ok: false, value: ERR_INVALID_LEVEL };
    if (price <= 0) return { ok: false, value: ERR_INVALID_PRICE };
    if (duration < 30 || duration > 240) return { ok: false, value: ERR_INVALID_DURATION };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (!language || language.length > 20) return { ok: false, value: ERR_INVALID_LANGUAGE };
    if (!timezone || timezone.length > 20) return { ok: false, value: ERR_INVALID_TIMEZONE };
    if (availability.length !== 7) return { ok: false, value: ERR_INVALID_AVAILABILITY };
    const key = `${student}-${tutor}`;
    if (this.state.proposals.has(key)) return { ok: false, value: ERR_ALREADY_PROPOSED };

    const nextId = this.state.nextMatchId;
    const expiry = this.blockHeight + this.state.proposalExpiry;
    const match: Match = {
      student,
      tutor,
      subject,
      level,
      price,
      duration,
      timestamp: this.blockHeight,
      status: 0,
      location,
      language,
      timezone,
      availability,
    };
    this.state.matches.set(nextId, match);
    this.state.proposals.set(key, { matchId: nextId, proposedAt: this.blockHeight, expiresAt: expiry });
    this.state.nextMatchId++;
    return { ok: true, value: nextId };
  }

  acceptMatch(student: string): Result<boolean> {
    const tutor = this.caller;
    const key = `${student}-${tutor}`;
    const proposal = this.state.proposals.get(key);
    if (!proposal) return { ok: false, value: ERR_MATCH_NOT_FOUND };
    if (this.blockHeight >= proposal.expiresAt) return { ok: false, value: ERR_PROPOSAL_EXPIRED };
    const match = this.state.matches.get(proposal.matchId);
    if (!match || match.status !== 0) return { ok: false, value: ERR_INVALID_STATUS };
    match.status = 1;
    this.state.matches.set(proposal.matchId, match);
    this.state.proposals.delete(key);
    const tutorList = this.state.tutorMatches.get(tutor) || [];
    if (tutorList.length >= 100) return { ok: false, value: ERR_MAX_PROPOSALS_EXCEEDED };
    tutorList.push(proposal.matchId);
    this.state.tutorMatches.set(tutor, tutorList);
    const studentList = this.state.studentMatches.get(student) || [];
    if (studentList.length >= 100) return { ok: false, value: ERR_MAX_PROPOSALS_EXCEEDED };
    studentList.push(proposal.matchId);
    this.state.studentMatches.set(student, studentList);
    return { ok: true, value: true };
  }

  declineMatch(student: string): Result<boolean> {
    const tutor = this.caller;
    const key = `${student}-${tutor}`;
    const proposal = this.state.proposals.get(key);
    if (!proposal) return { ok: false, value: ERR_MATCH_NOT_FOUND };
    const match = this.state.matches.get(proposal.matchId);
    if (!match || match.status !== 0) return { ok: false, value: ERR_INVALID_STATUS };
    match.status = 2;
    this.state.matches.set(proposal.matchId, match);
    this.state.proposals.delete(key);
    return { ok: true, value: true };
  }

  setSearchFilters(
    minRating: number,
    maxPrice: number,
    subjects: string[],
    levels: number[]
  ): Result<boolean> {
    if (minRating < 0 || minRating > 5) return { ok: false, value: ERR_INVALID_RATING };
    if (maxPrice <= 0) return { ok: false, value: ERR_INVALID_PRICE };
    this.state.searchFilters.set(this.caller, { minRating, maxPrice, subjects, levels });
    return { ok: true, value: true };
  }

  getMatchCount(): Result<number> {
    return { ok: true, value: this.state.nextMatchId };
  }
}

describe("MatchingEngine", () => {
  let contract: MatchingEngineMock;

  beforeEach(() => {
    contract = new MatchingEngineMock();
    contract.reset();
  });

  it("proposes a match successfully", () => {
    const result = contract.proposeMatch(
      "ST2TUTOR",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const match = contract.state.matches.get(0);
    expect(match?.subject).toBe("Math");
    expect(match?.level).toBe(5);
  });

  it("rejects self-match", () => {
    const result = contract.proposeMatch(
      "ST1STUDENT",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_SELF_MATCH);
  });

  it("rejects invalid subject", () => {
    const result = contract.proposeMatch(
      "ST2TUTOR",
      "",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SUBJECT);
  });

  it("rejects unverified tutor", () => {
    contract.verifiedTutors.delete("ST2TUTOR");
    const result = contract.proposeMatch(
      "ST2TUTOR",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("accepts a match successfully", () => {
    contract.proposeMatch(
      "ST2TUTOR",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    contract.caller = "ST2TUTOR";
    const result = contract.acceptMatch("ST1STUDENT");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const match = contract.state.matches.get(0);
    expect(match?.status).toBe(1);
  });

  it("rejects expired proposal", () => {
    contract.proposeMatch(
      "ST2TUTOR",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    contract.blockHeight = 200;
    contract.caller = "ST2TUTOR";
    const result = contract.acceptMatch("ST1STUDENT");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PROPOSAL_EXPIRED);
  });

  it("declines a match successfully", () => {
    contract.proposeMatch(
      "ST2TUTOR",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    contract.caller = "ST2TUTOR";
    const result = contract.declineMatch("ST1STUDENT");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const match = contract.state.matches.get(0);
    expect(match?.status).toBe(2);
  });

  it("sets search filters successfully", () => {
    const result = contract.setSearchFilters(4, 100, ["Math", "Science"], [5, 6]);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const filters = contract.state.searchFilters.get("ST1STUDENT");
    expect(filters?.minRating).toBe(4);
    expect(filters?.maxPrice).toBe(100);
  });

  it("rejects invalid min rating in filters", () => {
    const result = contract.setSearchFilters(6, 100, ["Math"], [5]);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_RATING);
  });

  it("returns correct match count", () => {
    contract.proposeMatch(
      "ST2TUTOR",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    const result = contract.getMatchCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(1);
  });

  it("rejects max proposals exceeded for tutor", () => {
    for (let i = 0; i < 100; i++) {
      contract.proposeMatch(
        "ST2TUTOR",
        "Math",
        5,
        50,
        60,
        "Online",
        "English",
        "UTC",
        [1, 2, 3, 4, 5, 6, 7]
      );
      contract.caller = "ST2TUTOR";
      contract.acceptMatch("ST1STUDENT");
      contract.caller = "ST1STUDENT";
    }
    contract.proposeMatch(
      "ST2TUTOR",
      "Math",
      5,
      50,
      60,
      "Online",
      "English",
      "UTC",
      [1, 2, 3, 4, 5, 6, 7]
    );
    contract.caller = "ST2TUTOR";
    const result = contract.acceptMatch("ST1STUDENT");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_PROPOSALS_EXCEEDED);
  });

  it("sets proposal expiry successfully", () => {
    contract.caller = "contract-caller";
    const result = contract.setProposalExpiry(200);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.proposalExpiry).toBe(200);
  });

  it("rejects invalid proposal expiry", () => {
    contract.caller = "contract-caller";
    const result = contract.setProposalExpiry(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_RATING);
  });
});