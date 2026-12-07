import { describe, expect, it } from "vitest";
import { extractedSchema, profileSchema, profileFromApi, profileToApi } from "../profile";
describe("profile validation",()=>{
 it("normalizes email and supplies empty arrays",()=>{const result=profileSchema.parse({fullName:" Example ",email:"USER@EXAMPLE.COM"});expect(result.email).toBe("user@example.com");expect(result.skills).toEqual([]);});
 it("rejects invalid email and unsafe links",()=>{expect(profileSchema.safeParse({fullName:"A",email:"bad",githubUrl:"javascript:alert(1)"}).success).toBe(false);});
 it("rejects unexpected AI fields",()=>{expect(extractedSchema.safeParse({skills:[],fabricated:"fact"}).success).toBe(false);});
 it("maps snake_case profile fields both ways without changing nested dates",()=>{ const input={full_name:"Example",email:"e@example.com",preferred_roles:["Engineer"],education:[{institution:"IIT",start_year:2020}]}; const profile=profileSchema.parse(profileFromApi(input)); expect(profile.fullName).toBe("Example"); expect(profileToApi(profile)).toMatchObject(input); expect(profileToApi({confirmedAt:"now",profileSource:"manual"})).toEqual({confirmed_at:"now",profile_source:"manual"}); });
});
