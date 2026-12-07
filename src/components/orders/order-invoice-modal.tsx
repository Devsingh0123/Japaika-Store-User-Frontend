"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ExternalLink,
  FileDown,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import {
  formatOrderDate,
  getInvoiceStatusMeta,
  getInvoiceTypeLabel,
  parseCheckoutError,
} from "@/lib/checkout-helpers";
import { formatPrice } from "@/lib/format";
import {
  useDownloadInvoicePdfMutation,
  useOrderInvoiceQuery,
} from "@/hooks/use-checkout";
import type { OrderInvoice } from "@/types/order";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface OrderInvoiceModalProps {
  isOpen: boolean;
  orderNumber: string;
  onClose: () => void;
}

function formatAddressLines(addr: {
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  district?: string | null;
  state: string | null;
  postalCode: string | null;
  country: string;
}): string[] {
  const lines: string[] = [];
  const street = [addr.addressLine1, addr.addressLine2]
    .filter(Boolean)
    .join(", ");
  if (street) {
    lines.push(street);
  }
  const region = [
    addr.city,
    addr.district && addr.district !== addr.city ? addr.district : null,
    addr.state,
  ]
    .filter(Boolean)
    .join(", ");
  const regionWithPostal = [region, addr.postalCode].filter(Boolean).join(" ");
  if (regionWithPostal) {
    lines.push(regionWithPostal);
  }
  if (addr.country) {
    lines.push(addr.country);
  }
  return lines;
}

function InvoiceDocumentBody({ invoice }: { invoice: OrderInvoice }) {
  const statusMeta = getInvoiceStatusMeta(invoice.invoiceStatus);
  const isIndia = invoice.country === "IN";
  const isGstRegime =
    invoice.taxRegime === "gst_intra_state" ||
    invoice.taxRegime === "gst_inter_state";
  const isIntraState = invoice.taxRegime === "gst_intra_state";
  const isCountryTaxInclusive = invoice.taxRegime === "country_tax_inclusive";
  const invoiceTaxLabel =
    invoice.taxLabel?.trim() || (isGstRegime || isIndia ? "GST" : "Tax");
  const sellerLines = formatAddressLines(invoice.seller);
  const buyerLines = formatAddressLines(invoice.buyer);
  const hasDiscount = Number(invoice.totals.discountAmount) > 0;

  return (
    <div className="space-y-6 text-sm">
      {/* Invoice Header Metadata */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface-subtle/60 p-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-accent uppercase">
              {getInvoiceTypeLabel(invoice.invoiceType)}
            </span>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
          <p className="font-mono text-lg font-semibold text-foreground select-all">
            {invoice.invoiceNumber}
          </p>
          <p className="text-xs text-muted-foreground">
            Order{" "}
            <span className="font-mono font-medium text-foreground">
              {invoice.orderNumber}
            </span>
            {invoice.issuedAt ? ` · Issued ${formatOrderDate(invoice.issuedAt)}` : ""}
          </p>
        </div>

        <div className="space-y-0.5 text-left text-xs sm:text-right">
          {invoice.placeOfSupply ? (
            <p className="text-muted-foreground">
              Place of Supply:{" "}
              <span className="font-medium text-foreground">
                {invoice.placeOfSupply}
              </span>
            </p>
          ) : null}
          <p className="text-muted-foreground">
            Currency:{" "}
            <span className="font-medium text-foreground">
              {invoice.currency}
            </span>
          </p>
          {invoice.seller.gstin ? (
            <p className="text-muted-foreground">
              GSTIN:{" "}
              <span className="font-mono font-medium text-foreground">
                {invoice.seller.gstin}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      {/* Seller & Buyer Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Sold By
          </p>
          <p className="mt-1.5 text-sm font-semibold text-foreground">
            {invoice.seller.legalName}
          </p>
          <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
            {sellerLines.map((line, idx) => (
              <p key={`seller-${idx}`}>{line}</p>
            ))}
            {invoice.seller.email ? <p>{invoice.seller.email}</p> : null}
            {invoice.seller.phone ? (
              <p className="tabular-nums">{invoice.seller.phone}</p>
            ) : null}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Billed & Shipped To
          </p>
          <p className="mt-1.5 text-sm font-semibold text-foreground">
            {invoice.buyer.fullName || invoice.buyer.email || "Customer"}
          </p>
          <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
            {buyerLines.map((line, idx) => (
              <p key={`buyer-${idx}`}>{line}</p>
            ))}
            {invoice.buyer.email ? <p>{invoice.buyer.email}</p> : null}
            {invoice.buyer.phone ? (
              <p className="tabular-nums">{invoice.buyer.phone}</p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[540px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold text-muted-foreground uppercase">
              <th className="px-3 py-2.5">#</th>
              <th className="px-3 py-2.5">Item</th>
              {isIndia ? <th className="px-3 py-2.5">HSN</th> : null}
              <th className="px-3 py-2.5 text-right">Qty</th>
              <th className="px-3 py-2.5 text-right">Rate</th>
              {hasDiscount ? (
                <th className="px-3 py-2.5 text-right">Discount</th>
              ) : null}
              {isGstRegime ? (
                <>
                  <th className="px-3 py-2.5 text-right">Taxable</th>
                  {isIntraState ? (
                    <>
                      <th className="px-3 py-2.5 text-right">CGST</th>
                      <th className="px-3 py-2.5 text-right">SGST</th>
                    </>
                  ) : (
                    <th className="px-3 py-2.5 text-right">IGST</th>
                  )}
                </>
              ) : isCountryTaxInclusive ? (
                <>
                  <th className="px-3 py-2.5 text-right">Taxable</th>
                  <th className="px-3 py-2.5 text-right">{invoiceTaxLabel}</th>
                </>
              ) : null}
              <th className="px-3 py-2.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70 bg-card tabular-nums">
            {invoice.items.map((item) => (
              <tr key={`${item.srNo}-${item.sku}`}>
                <td className="px-3 py-2.5 text-muted-foreground">
                  {item.srNo}
                </td>
                <td className="px-3 py-2.5">
                  <p className="font-medium text-foreground">
                    {item.productName}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.variantTitle ? `${item.variantTitle} · ` : ""}
                    <span className="font-mono">{item.sku}</span>
                  </p>
                </td>
                {isIndia ? (
                  <td className="px-3 py-2.5 font-mono text-muted-foreground">
                    {item.hsnCode || "—"}
                  </td>
                ) : null}
                <td className="px-3 py-2.5 text-right">{item.quantity}</td>
                <td className="px-3 py-2.5 text-right">
                  {formatPrice(item.unitEffectivePrice, invoice.currency)}
                </td>
                {hasDiscount ? (
                  <td className="px-3 py-2.5 text-right text-success">
                    {Number(item.discountAmount) > 0
                      ? `-${formatPrice(item.discountAmount, invoice.currency)}`
                      : "—"}
                  </td>
                ) : null}
                {isGstRegime ? (
                  <>
                    <td className="px-3 py-2.5 text-right">
                      {formatPrice(item.taxableValue, invoice.currency)}
                    </td>
                    {isIntraState ? (
                      <>
                        <td className="px-3 py-2.5 text-right">
                          {formatPrice(item.cgstAmount, invoice.currency)}
                          <span className="block text-[10px] text-muted-foreground">
                            ({Number(item.cgstRate)}%)
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {formatPrice(item.sgstAmount, invoice.currency)}
                          <span className="block text-[10px] text-muted-foreground">
                            ({Number(item.sgstRate)}%)
                          </span>
                        </td>
                      </>
                    ) : (
                      <td className="px-3 py-2.5 text-right">
                        {formatPrice(item.igstAmount, invoice.currency)}
                        <span className="block text-[10px] text-muted-foreground">
                          ({Number(item.igstRate)}%)
                        </span>
                      </td>
                    )}
                  </>
                ) : isCountryTaxInclusive ? (
                  <>
                    <td className="px-3 py-2.5 text-right">
                      {formatPrice(item.taxableValue, invoice.currency)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {formatPrice(item.taxAmount, invoice.currency)}
                      <span className="block text-[10px] text-muted-foreground">
                        ({Number(item.taxRate)}%)
                      </span>
                    </td>
                  </>
                ) : null}
                <td className="px-3 py-2.5 text-right font-semibold text-foreground">
                  {formatPrice(item.netLineTotal, invoice.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* HSN Tax Summary (India only) */}
      {isIndia && invoice.hsnSummary.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            HSN Tax Summary
          </h3>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[420px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold text-muted-foreground uppercase">
                  <th className="px-3 py-2">HSN</th>
                  <th className="px-3 py-2 text-right">GST Rate</th>
                  <th className="px-3 py-2 text-right">Taxable Value</th>
                  {isIntraState ? (
                    <>
                      <th className="px-3 py-2 text-right">CGST</th>
                      <th className="px-3 py-2 text-right">SGST</th>
                    </>
                  ) : (
                    <th className="px-3 py-2 text-right">IGST</th>
                  )}
                  <th className="px-3 py-2 text-right">Total Tax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 bg-card tabular-nums">
                {invoice.hsnSummary.map((row) => (
                  <tr key={`${row.hsnCode}-${row.taxRate}`}>
                    <td className="px-3 py-2 font-mono">{row.hsnCode}</td>
                    <td className="px-3 py-2 text-right">
                      {Number(row.taxRate)}%
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatPrice(row.taxableValue, invoice.currency)}
                    </td>
                    {isIntraState ? (
                      <>
                        <td className="px-3 py-2 text-right">
                          {formatPrice(row.cgstAmount, invoice.currency)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {formatPrice(row.sgstAmount, invoice.currency)}
                        </td>
                      </>
                    ) : (
                      <td className="px-3 py-2 text-right">
                        {formatPrice(row.igstAmount, invoice.currency)}
                      </td>
                    )}
                    <td className="px-3 py-2 text-right font-medium text-foreground">
                      {formatPrice(row.totalTaxAmount, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Totals & Amount in Words */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/40 p-4 sm:col-span-7">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Amount in Words
          </p>
          <p className="text-xs font-medium text-foreground">
            {invoice.totals.amountInWords}
          </p>

          {invoice.payment.razorpayPaymentId ? (
            <p className="pt-2 font-mono text-[11px] text-muted-foreground">
              Payment Ref: {invoice.payment.razorpayPaymentId}
              {invoice.payment.paidAt
                ? ` · Paid ${formatOrderDate(invoice.payment.paidAt)}`
                : ""}
            </p>
          ) : null}

          {invoice.payment.razorpayRefundId ? (
            <p className="font-mono text-[11px] text-muted-foreground">
              Refund Ref: {invoice.payment.razorpayRefundId}
              {invoice.payment.refundAmount
                ? ` (${formatPrice(invoice.payment.refundAmount, invoice.currency)})`
                : ""}
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-border bg-card p-4 sm:col-span-5">
          <dl className="space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="font-medium text-foreground">
                {formatPrice(invoice.totals.subtotalAmount, invoice.currency)}
              </dd>
            </div>
            {hasDiscount ? (
              <div className="flex justify-between gap-2 text-success">
                <dt>
                  Discount
                  {invoice.totals.couponCode
                    ? ` (${invoice.totals.couponCode})`
                    : ""}
                </dt>
                <dd className="font-medium">
                  -{formatPrice(invoice.totals.discountAmount, invoice.currency)}
                </dd>
              </div>
            ) : null}
            {Number(invoice.totals.taxAmount) > 0 ? (
              <div className="flex justify-between gap-2 text-muted-foreground">
                <dt>Included {invoiceTaxLabel}</dt>
                <dd>
                  {formatPrice(invoice.totals.taxAmount, invoice.currency)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd className="font-medium text-foreground">
                {Number(invoice.totals.shippingAmount) === 0
                  ? "Free"
                  : formatPrice(invoice.totals.shippingAmount, invoice.currency)}
              </dd>
            </div>
          </dl>

          <Separator className="my-2.5" />

          <div className="flex items-baseline justify-between gap-2 tabular-nums">
            <span className="text-xs font-semibold text-foreground">
              Grand Total
            </span>
            <span className="text-base font-semibold text-foreground">
              {formatPrice(invoice.totals.grandTotalAmount, invoice.currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Legal / Export Notes */}
      {invoice.notes.length > 0 ? (
        <ul className="space-y-1 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
          {invoice.notes.map((note, idx) => (
            <li key={`note-${idx}`}>• {note}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function OrderInvoiceModal({
  isOpen,
  orderNumber,
  onClose,
}: OrderInvoiceModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [activeDisposition, setActiveDisposition] = useState<
    "attachment" | "inline" | null
  >(null);

  const invoiceQuery = useOrderInvoiceQuery(orderNumber, { enabled: isOpen });
  const downloadPdfMutation = useDownloadInvoicePdfMutation();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  async function handlePdfAction(disposition: "attachment" | "inline") {
    setPdfError(null);
    setActiveDisposition(disposition);
    try {
      await downloadPdfMutation.mutateAsync({ orderNumber, disposition });
    } catch (error) {
      setPdfError(parseCheckoutError(error).message);
    } finally {
      setActiveDisposition(null);
    }
  }

  const invoice = invoiceQuery.data?.invoice ?? null;

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 bg-primary/45 backdrop-blur-[1px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Invoice for order ${orderNumber}`}
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-5 py-4">
              <div className="flex items-center gap-2.5">
                <FileText aria-hidden="true" className="size-5 text-accent" />
                <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                  Invoice
                </h2>
              </div>

              <Button
                ref={closeButtonRef}
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={onClose}
                aria-label="Close invoice preview"
              >
                <X aria-hidden="true" className="size-5" />
              </Button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {pdfError ? (
                <div className="mb-4">
                  <StatusBanner variant="error">{pdfError}</StatusBanner>
                </div>
              ) : null}

              {invoiceQuery.isPending ? (
                <div
                  aria-busy="true"
                  aria-label="Loading invoice"
                  className="space-y-4"
                >
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Skeleton className="h-28 w-full rounded-xl" />
                    <Skeleton className="h-28 w-full rounded-xl" />
                  </div>
                  <Skeleton className="h-44 w-full rounded-xl" />
                </div>
              ) : invoiceQuery.isError ? (
                <StatusBanner variant="error" title="Invoice unavailable">
                  <p>{parseCheckoutError(invoiceQuery.error).message}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void invoiceQuery.refetch()}
                    className="mt-2.5"
                  >
                    Retry
                  </Button>
                </StatusBanner>
              ) : invoice ? (
                <InvoiceDocumentBody invoice={invoice} />
              ) : null}
            </div>

            {/* Modal Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-5 py-3.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="min-h-10"
              >
                Close
              </Button>

              {invoice ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={downloadPdfMutation.isPending}
                    onClick={() => void handlePdfAction("inline")}
                    className="min-h-10 gap-1.5 text-xs font-semibold"
                  >
                    {activeDisposition === "inline" ? (
                      <Loader2
                        aria-hidden="true"
                        className="size-3.5 animate-spin"
                      />
                    ) : (
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                    )}
                    <span>Open PDF</span>
                  </Button>

                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={downloadPdfMutation.isPending}
                    onClick={() => void handlePdfAction("attachment")}
                    className="min-h-10 gap-1.5 text-xs font-semibold"
                  >
                    {activeDisposition === "attachment" ? (
                      <Loader2
                        aria-hidden="true"
                        className="size-3.5 animate-spin"
                      />
                    ) : (
                      <FileDown aria-hidden="true" className="size-3.5" />
                    )}
                    <span>Download PDF</span>
                  </Button>
                </div>
              ) : null}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
