import { describe, expect, it } from "vitest";

import type { PlatformSettings } from "./api";
import {
  parseEmails,
  settingsChanges,
  settingsErrorsFromApi,
  settingsForm,
  supportSignIn,
  validateSettings,
} from "./settings-form";

const base: PlatformSettings = {
  company_name: "KenteEdu Ltd",
  company_tin: "C0012345678",
  support_phone: "030 200 0000",
  support_email: "support@kenteedu.com",
  onboarding_alert_emails: ["onboarding@kenteedu.com"],
  custom_domains_enabled: true,
  support_sign_in_requires_school_approval: true,
  support_sign_in_super_admin_only: false,
  require_two_step_for_school_admins: true,
  lockout_threshold: 5,
  messaging: {
    sms_provider: "Arkesel",
    sms_sender_id: "KENTEEDU",
    email_provider: "Resend",
    from_address: "KenteEdu <hello@kenteedu.com>",
  },
  domains: { base_domain: "kenteedu.com", reserved_subdomains: ["admin", "api", "www"] },
  updated_at: null,
  updated_by: null,
};

describe("support sign-in choice", () => {
  it("maps the API's two switches to one choice", () => {
    expect(supportSignIn(true, false)).toBe("approval");
    expect(supportSignIn(true, true)).toBe("approval_super_admin");
    expect(supportSignIn(false, true)).toBe("super_admin");
    expect(supportSignIn(false, false)).toBe("anyone");
  });
});

describe("parseEmails", () => {
  it("accepts lines, commas and semicolons, without repeats", () => {
    expect(parseEmails(" a@k.com, B@k.com\n\nb@k.com; c@k.com ")).toEqual([
      "a@k.com",
      "b@k.com",
      "c@k.com",
    ]);
    expect(parseEmails("   ")).toEqual([]);
  });
});

describe("validateSettings", () => {
  it("accepts what the API sent", () => {
    expect(validateSettings(settingsForm(base))).toEqual({});
  });

  it("explains each problem", () => {
    const errors = validateSettings({
      ...settingsForm(base),
      company_name: " ",
      support_phone: "12345",
      support_email: "support@",
      onboarding_alert_emails: "ok@k.com, nope",
    });
    expect(Object.keys(errors).sort()).toEqual([
      "company_name",
      "onboarding_alert_emails",
      "support_email",
      "support_phone",
    ]);
    expect(errors.onboarding_alert_emails).toBe("nope isn’t an email address.");
  });
});

describe("settingsChanges", () => {
  it("sends nothing when nothing changed", () => {
    expect(settingsChanges(settingsForm(base), base)).toEqual({});
  });

  it("sends only the changed fields, tidied", () => {
    expect(
      settingsChanges(
        {
          ...settingsForm(base),
          support_email: " Help@KenteEdu.com ",
          onboarding_alert_emails: "onboarding@kenteedu.com, sales@kenteedu.com",
          support_sign_in: "super_admin",
          lockout_threshold: 3,
        },
        base,
      ),
    ).toEqual({
      support_email: "help@kenteedu.com",
      onboarding_alert_emails: ["onboarding@kenteedu.com", "sales@kenteedu.com"],
      support_sign_in_requires_school_approval: false,
      support_sign_in_super_admin_only: true,
      lockout_threshold: 3,
    });
  });
});

describe("settingsErrorsFromApi", () => {
  it("puts list and switch errors on their controls", () => {
    expect(
      settingsErrorsFromApi({
        "onboarding_alert_emails.1": ["Enter a valid email address."],
        support_sign_in_super_admin_only: ["Must be a valid boolean."],
        company_tin: ["Ensure this field has no more than 30 characters."],
      }),
    ).toEqual({
      company_tin: "Ensure this field has no more than 30 characters.",
      onboarding_alert_emails: "Enter a valid email address.",
      support_sign_in: "Must be a valid boolean.",
    });
  });
});
