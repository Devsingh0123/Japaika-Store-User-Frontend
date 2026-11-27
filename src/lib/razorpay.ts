import type { RazorpayCheckoutPayload } from "@/types/order";

const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
const SCRIPT_LOAD_TIMEOUT_MS = 12_000;

export interface RazorpaySuccessResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailureEvent {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

interface RazorpayInstance {
  open: () => void;
  close: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailureEvent) => void
  ) => void;
}

interface RazorpayConstructorOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResult) => void;
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
}

interface RazorpayConstructor {
  new (options: RazorpayConstructorOptions): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let activeScriptPromise: Promise<RazorpayConstructor> | null = null;

/**
 * Lazily loads Razorpay's official browser Checkout script on demand.
 * Deduplicates concurrent calls and clears failed promises so retries succeed.
 */
export function loadRazorpayScript(): Promise<RazorpayConstructor> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(
      new Error("Razorpay Checkout is only available in a browser environment.")
    );
  }

  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }

  if (activeScriptPromise) {
    return activeScriptPromise;
  }

  activeScriptPromise = new Promise<RazorpayConstructor>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    );

    const timer = window.setTimeout(() => {
      activeScriptPromise = null;
      reject(
        new Error(
          "Payment gateway took too long to load. Please check your connection and try again."
        )
      );
    }, SCRIPT_LOAD_TIMEOUT_MS);

    function cleanup() {
      window.clearTimeout(timer);
    }

    function handleLoad() {
      cleanup();
      if (window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        activeScriptPromise = null;
        reject(
          new Error("Payment gateway failed to initialize. Please try again.")
        );
      }
    }

    function handleError() {
      cleanup();
      activeScriptPromise = null;
      reject(
        new Error(
          "Unable to load Razorpay Checkout. Please check your connection or disable ad blockers and try again."
        )
      );
    }

    if (existingScript) {
      existingScript.addEventListener("load", handleLoad, { once: true });
      existingScript.addEventListener("error", handleError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    document.body.appendChild(script);
  });

  return activeScriptPromise;
}

export type RazorpayModalOutcome =
  | {
      status: "paid";
      response: RazorpaySuccessResult;
    }
  | {
      status: "failed";
      message: string;
      code?: string;
    }
  | {
      status: "dismissed";
    };

export async function openRazorpayCheckout(params: {
  orderNumber: string;
  razorpay: RazorpayCheckoutPayload;
}): Promise<RazorpayModalOutcome> {
  const Razorpay = await loadRazorpayScript();

  return new Promise<RazorpayModalOutcome>((resolve) => {
    let settled = false;
    function settle(outcome: RazorpayModalOutcome) {
      if (settled) {
        return;
      }
      settled = true;
      resolve(outcome);
    }

    const { orderNumber, razorpay } = params;
    const prefill: RazorpayConstructorOptions["prefill"] = {};
    if (razorpay.prefill.name) {
      prefill.name = razorpay.prefill.name;
    }
    if (razorpay.prefill.email) {
      prefill.email = razorpay.prefill.email;
    }
    if (razorpay.prefill.contact) {
      prefill.contact = razorpay.prefill.contact;
    }

    const instance = new Razorpay({
      key: razorpay.keyId,
      amount: razorpay.amountMinor,
      currency: razorpay.currency,
      name: "Japaika",
      description: `Order ${orderNumber}`,
      order_id: razorpay.razorpayOrderId,
      prefill,
      notes: {
        orderNumber,
      },
      theme: {
        color: "#1A2332",
      },
      handler: (response) => {
        settle({ status: "paid", response });
      },
      modal: {
        escape: true,
        backdropclose: false,
        ondismiss: () => {
          settle({ status: "dismissed" });
        },
      },
    });

    instance.on("payment.failed", (event) => {
      const description =
        event?.error?.description?.trim() ||
        "Your payment could not be completed. Please try again or use another payment method.";
      settle({
        status: "failed",
        message: description,
        code: event?.error?.code,
      });
    });

    instance.open();
  });
}
