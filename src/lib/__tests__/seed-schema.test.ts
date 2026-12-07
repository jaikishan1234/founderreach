import { describe, expect, it } from "vitest";
import { founderSchema } from "../seed-schema";

const founder = { startup_slug:"example", full_name:"Example Founder", role:"Founder", title:null, source_urls:[{url:"https://example.com/team",source_type:"official_website",accessed_at:"2026-12-07",supports:["role"]}] };
describe("founder seed email evidence",()=>{
  it("rejects addresses without provenance",()=>{expect(founderSchema.safeParse({...founder,email:"founder@example.com"}).success).toBe(false);});
  it("keeps a publicly sourced address unverified",()=>{const parsed=founderSchema.parse({...founder,email:" Founder@Example.com ",email_source_type:"public",email_source_url:"https://example.com/team",email_verification_status:"unverified",audit_update_fields:["email"]}); expect(parsed.email).toBe("founder@example.com"); expect(parsed.email_verification_status).toBe("unverified");});
  it("rejects inferred addresses marked valid",()=>{expect(founderSchema.safeParse({...founder,email:"founder@example.com",email_source_type:"inferred",email_source_url:"https://example.com/team",email_verification_status:"valid"}).success).toBe(false);});
  it("permits an explicit audited removal with cleared evidence",()=>{expect(founderSchema.safeParse({...founder,email:null,email_source_type:"unknown",email_source_url:null,email_verification_status:"unknown",email_verification_method:null,email_checked_at:null,audit_update_fields:["email"]}).success).toBe(true);});
  it("rejects a removal that retains stale evidence",()=>{expect(founderSchema.safeParse({...founder,email:null,email_source_type:"public",email_source_url:"https://example.com/team",email_verification_status:"unverified",audit_update_fields:["email"]}).success).toBe(false);});
});
