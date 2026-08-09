"use client";

import { useQuery } from "@tanstack/react-query";
import { addressService } from "@/services/address.service";
import { Input } from "@/components/common/Input";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import dynamic from "next/dynamic";
import { MapPin, ExternalLink } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import type { Address } from "@/types";
import {
  buildMapAddress,
  getGoogleMapsLinkFromAddress,
  getGoogleMapsLink,
} from "@/lib/formatter";
import { validateAddress } from "@/lib/validator";
import { useTranslations } from "next-intl";

const MapPicker = dynamic(
  () =>
    import("@/features/checkout/components/MapPicker").then((m) => m.MapPicker),
  { ssr: false }
);

interface AddressFormProps {
  onSubmit: (address: Omit<Address, "id">) => void;
  loading?: boolean;
  submitLabel?: string;
}

function roundCoord(n: number) {
  return Math.round(n * 1e6) / 1e6;
}

export function AddressForm({ onSubmit, loading, submitLabel }: AddressFormProps) {
  const t = useTranslations();
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    provinceCode: "",
    provinceName: "",
    wardCode: "",
    wardName: "",
    street: "",
    note: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showMap, setShowMap] = useState(false);
  const [mapSession, setMapSession] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [coordsPinned, setCoordsPinned] = useState(false);
  const [latText, setLatText] = useState("");
  const [lngText, setLngText] = useState("");

  const { data: provinces } = useQuery({
    queryKey: ["provinces"],
    queryFn: addressService.getProvinces,
  });

  const { data: wards } = useQuery({
    queryKey: ["wards", form.provinceCode],
    queryFn: () => addressService.getWards(form.provinceCode),
    enabled: !!form.provinceCode,
  });

  useEffect(() => {
    if (!form.wardCode) {
      if (!coordsPinned) {
        setCoords(null);
        setLatText("");
        setLngText("");
      }
      return;
    }
    if (coordsPinned) return;

    let cancelled = false;
    void addressService
      .getCoordinates(form.wardCode, form.provinceCode)
      .then((c) => {
        if (cancelled) return;
        setCoords(c);
        setLatText(String(roundCoord(c.lat)));
        setLngText(String(roundCoord(c.lng)));
      })
      .catch(() => {
        if (!cancelled) setCoords(null);
      });
    return () => {
      cancelled = true;
    };
  }, [form.wardCode, form.provinceCode, coordsPinned]);

  const applyCoords = (lat: number, lng: number, pinned = true) => {
    const next = { lat: roundCoord(lat), lng: roundCoord(lng) };
    setCoords(next);
    setLatText(String(next.lat));
    setLngText(String(next.lng));
    if (pinned) setCoordsPinned(true);
  };

  const openMap = () => {
    setMapSession((n) => n + 1);
    setShowMap(true);
  };

  const provinceOptions = useMemo(
    () => provinces?.map((p) => ({ value: p.code, label: p.name })) ?? [],
    [provinces]
  );

  const wardOptions = useMemo(
    () => wards?.map((w) => ({ value: w.code, label: w.name })) ?? [],
    [wards]
  );

  const mapAddress = useMemo(
    () => buildMapAddress(form.street, form.wardName, form.provinceName),
    [form.street, form.wardName, form.provinceName]
  );

  const canShowMap = Boolean(form.wardCode && form.provinceName && form.wardName);

  const commitLatLngInputs = () => {
    const lat = Number(latText);
    const lng = Number(lngText);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
    applyCoords(lat, lng, true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateAddress(form);
    if (validationErrors.length) {
      const errMap: Record<string, string> = {};
      validationErrors.forEach((err) => {
        errMap[err.field] = err.message;
      });
      setErrors(errMap);
      return;
    }
    setErrors({});
    onSubmit({ ...form, lat: coords?.lat, lng: coords?.lng });
  };

  const mapsHref =
    coords != null
      ? getGoogleMapsLink(coords.lat, coords.lng)
      : getGoogleMapsLinkFromAddress(mapAddress);

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("order.fullName")}
            name="fullName"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            error={errors.fullName}
            placeholder={t("order.fullNamePlaceholder")}
          />
          <Input
            label={t("order.phone")}
            name="phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            error={errors.phone}
            placeholder={t("order.phonePlaceholder")}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SearchableSelect
            label={t("order.province")}
            placeholder={t("order.provincePlaceholder")}
            searchPlaceholder={t("order.provinceSearch")}
            value={form.provinceCode}
            options={provinceOptions}
            error={errors.provinceCode}
            onChange={(code, option) => {
              setCoordsPinned(false);
              setForm({
                ...form,
                provinceCode: code,
                provinceName: option?.label || "",
                wardCode: "",
                wardName: "",
              });
            }}
          />

          <SearchableSelect
            label={t("order.ward")}
            placeholder={t("order.wardPlaceholder")}
            searchPlaceholder={t("order.wardSearch")}
            value={form.wardCode}
            options={wardOptions}
            disabled={!form.provinceCode}
            error={errors.wardCode}
            emptyText={
              form.provinceCode ? t("order.wardEmpty") : t("order.wardNeedProvince")
            }
            onChange={(code, option) => {
              setCoordsPinned(false);
              setForm({
                ...form,
                wardCode: code,
                wardName: option?.label || "",
              });
            }}
          />
        </div>

        <Input
          label={t("order.street")}
          name="street"
          value={form.street}
          onChange={(e) => setForm({ ...form, street: e.target.value })}
          error={errors.street}
          placeholder={t("order.streetPlaceholder")}
        />

        <Input
          label={t("order.note")}
          name="note"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          placeholder={t("order.notePlaceholder")}
        />

        {canShowMap && (
          <div className="space-y-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 shrink-0 text-pink-600" />
              <div className="min-w-0 flex-1 text-sm text-slate-600">{mapAddress}</div>
              <Button type="button" variant="outline" size="sm" onClick={openMap}>
                {t("order.viewMap")}
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label={t("order.lat")}
                name="lat"
                value={latText}
                onChange={(e) => setLatText(e.target.value)}
                onBlur={commitLatLngInputs}
                placeholder="21.0285"
                inputMode="decimal"
              />
              <Input
                label={t("order.lng")}
                name="lng"
                value={lngText}
                onChange={(e) => setLngText(e.target.value)}
                onBlur={commitLatLngInputs}
                placeholder="105.8542"
                inputMode="decimal"
              />
            </div>
            <p className="text-[11px] text-slate-400">{t("order.coordsHint")}</p>
          </div>
        )}

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {t("order.codOnly")}
        </div>

        <Button type="submit" loading={loading} className="w-full">
          {submitLabel || t("order.submit")}
        </Button>
      </form>

      <Modal
        open={showMap}
        onClose={() => setShowMap(false)}
        title={t("order.mapTitle")}
        size="lg"
      >
        {canShowMap ? (
          <div>
            <p className="mb-2 text-sm text-slate-600">{mapAddress}</p>
            <p className="mb-3 text-xs text-slate-400">{t("order.mapClickHint")}</p>
            <MapPicker
              key={mapSession}
              lat={coords?.lat ?? null}
              lng={coords?.lng ?? null}
              onPick={(lat, lng) => applyCoords(lat, lng, true)}
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input
                label={t("order.lat")}
                name="lat-modal"
                value={latText}
                onChange={(e) => setLatText(e.target.value)}
                onBlur={commitLatLngInputs}
                placeholder="21.0285"
                inputMode="decimal"
              />
              <Input
                label={t("order.lng")}
                name="lng-modal"
                value={lngText}
                onChange={(e) => setLngText(e.target.value)}
                onBlur={commitLatLngInputs}
                placeholder="105.8542"
                inputMode="decimal"
              />
            </div>
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-pink-600 hover:text-pink-700"
            >
              {t("order.openMaps")} <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
