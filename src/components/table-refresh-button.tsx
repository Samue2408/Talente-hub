"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";

type TableRefreshButtonProps = {
  onRefresh?: () => void | Promise<void>;
  disabled?: boolean;
};

export default function TableRefreshButton({
  onRefresh,
  disabled = false,
}: TableRefreshButtonProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const isRefreshing = refreshing || isPending;

  const refresh = () => {
    if (onRefresh) {
      void (async () => {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      })();
      return;
    }

    startTransition(() => router.refresh());
  };

  return (
    <ButtonsHub
      variant="secondary"
      icon="refresh-cw"
      onClick={refresh}
      disabled={disabled || isRefreshing}
      ariaLabel={isRefreshing ? "Actualizando tabla" : "Actualizar tabla"}
      title={isRefreshing ? "Actualizando…" : "Actualizar"}
    >
      {isRefreshing ? "Actualizando…" : "Actualizar"}
    </ButtonsHub>
  );
}
