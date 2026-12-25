import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/i18n/locales/ar/consultation.json";
import type { CreateConsultationRequestInput } from "@/lib/domain/consultation-request";
import { ConsultationForm } from "./consultation-form";

const submit = vi.hoisted(() => vi.fn<(body: CreateConsultationRequestInput) => void>());

vi.mock("@/lib/mutations/use-consultation-request", () => ({
  useConsultationRequest: () => ({ submit, submitAsync: vi.fn(), loading: false, isSuccess: false }),
}));

// Same reason as lecture-gate.test.tsx: vitest cannot resolve next-intl's `next/navigation` import.
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));

function submitWithPhone(phone: string) {
  render(
    <NextIntlClientProvider locale="ar" messages={{ consultation: messages }}>
      <ConsultationForm doctorName="د. أمنية" />
    </NextIntlClientProvider>,
  );
  fireEvent.change(screen.getByLabelText(messages.form.name, { exact: false }), { target: { value: "منى" } });
  fireEvent.change(screen.getByLabelText(messages.form.phone, { exact: false }), { target: { value: phone } });
  fireEvent.click(screen.getByRole("button", { name: messages.form.submit }));
}

beforeEach(() => {
  submit.mockReset();
});

describe("ConsultationForm phone", () => {
  it.each([
    ["Arabic digits", "٠١٠١٢٣٤٥٦٧٨"],
    ["Latin digits", "01012345678"],
  ])("accepts %s and sends Latin ones", async (_label, phone) => {
    submitWithPhone(phone);
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
    expect(submit.mock.calls[0][0].phone).toBe("01012345678");
  });

  it("still rejects something that is not a phone number", async () => {
    submitWithPhone("abc");
    expect(await screen.findByText(messages.form.validation.phoneInvalid)).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });
});
