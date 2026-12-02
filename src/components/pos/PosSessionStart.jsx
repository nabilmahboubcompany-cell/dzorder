import { useEffect, useState } from "react";
import { Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NONE = "__none";

export default function PosSessionStart({ locations = [], wallets = [], canSell = true, onStart, isPending = false }) {
  const defaultLocation = locations.find((location) => location.is_default)?.id || locations[0]?.id || "";
  const defaultWallet = wallets.find((wallet) => wallet.is_default)?.id || wallets[0]?.id || "";
  const [locationId, setLocationId] = useState(defaultLocation);
  const [walletId, setWalletId] = useState(defaultWallet);
  const [terminal, setTerminal] = useState("POS-1");

  useEffect(() => {
    if (!locationId && defaultLocation) setLocationId(defaultLocation);
    if (!walletId && defaultWallet) setWalletId(defaultWallet);
  }, [defaultLocation, defaultWallet, locationId, walletId]);

  return (
    <section className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div>
        <h2 className="font-display text-[15px] font-semibold text-foreground">بدء جلسة</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">اختر المخزن والمحفظة قبل أول عملية بيع.</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[11.5px] text-muted-foreground">المخزون</span>
          <Select value={locationId || NONE} onValueChange={(value) => setLocationId(value === NONE ? "" : value)}>
            <SelectTrigger className="h-9 text-[12.5px]">
              <SelectValue placeholder="بدون مخزن" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>بدون مخزن</SelectItem>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11.5px] text-muted-foreground">المحافظ</span>
          <Select value={walletId || NONE} onValueChange={(value) => setWalletId(value === NONE ? "" : value)}>
            <SelectTrigger className="h-9 text-[12.5px]">
              <SelectValue placeholder="بدون محفظة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>بدون محفظة</SelectItem>
              {wallets.map((wallet) => (
                <SelectItem key={wallet.id} value={wallet.id}>
                  {wallet.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11.5px] text-muted-foreground">الجهاز</span>
        <Input
          value={terminal}
          onChange={(event) => setTerminal(event.target.value)}
          className="h-9 text-[12.5px]"
          maxLength={40}
          disabled={!canSell}
        />
      </label>

      <Button
        type="button"
        className="w-full"
        disabled={!canSell || isPending}
        onClick={() =>
          onStart?.({
            stock_location_id: locationId || "",
            wallet_id: walletId || "",
            terminal: terminal || "POS-1",
          })
        }
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
        بدء جلسة
      </Button>
    </section>
  );
}