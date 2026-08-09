"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CheckCircle } from "lucide-react";
import { AddressForm } from "@/features/checkout/components/AddressForm";
import { createCodOrder } from "@/features/checkout/api";
import type { Address, Order } from "@/types";

type OrderFormBlockProps = {
  title?: string;
  description?: string;
  submitLabel?: string;
  successMessage?: string;
  padding?: string;
  /** When true (Puck editor), skip real submit */
  isEditing?: boolean;
};

export function OrderFormBlock({
  title,
  description,
  submitLabel,
  successMessage,
  padding = "32px",
  isEditing = false,
}: OrderFormBlockProps) {
  const t = useTranslations();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: createCodOrder,
    onSuccess: (data) => {
      setOrder(data);
      setError("");
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : t("order.submitFailed"));
    },
  });

  const handleSubmit = (address: Omit<Address, "id">) => {
    if (isEditing) {
      setError(t("order.editorHint"));
      return;
    }
    mutation.mutate(address);
  };

  if (order) {
    return (
      <div style={{ padding }} className="mx-auto max-w-lg text-center">
        <CheckCircle className="mx-auto h-14 w-14 text-emerald-500" />
        <h2 className="mt-4 text-xl font-bold text-slate-900">
          {successMessage || t("order.successTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          {t("order.successId", { id: order.id })}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {successMessage ? null : t("order.successHint")}
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding }} className="mx-auto max-w-xl">
      {title ? (
        <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
      ) : null}
      {description ? (
        <p className="mt-2 text-sm text-slate-500">{description}</p>
      ) : null}
      <div className={title || description ? "mt-6" : undefined}>
        <AddressForm
          onSubmit={handleSubmit}
          loading={mutation.isPending}
          submitLabel={submitLabel}
        />
      </div>
      {error ? <p className="mt-3 text-sm text-red-500">{error}</p> : null}
    </div>
  );
}
