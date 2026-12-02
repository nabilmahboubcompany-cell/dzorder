import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Banknote, Download, Loader2, Package, Plus, Truck, Users, Wallet as WalletIcon } from "lucide-react";
import { getWalletsWorkspace } from "@/lib/wallet-fns";
import { downloadCsv, formatDate, formatMoney } from "@/lib/constants";
import { EmptyState, PageHeader, Panel, PanelHeader } from "@/components/dashboard/ui";
import KpiRow from "@/components/dashboard/KpiRow";
import WalletTxDialog from "@/components/finance/WalletTxDialog";
import TransferDialog from "@/components/finance/TransferDialog";
import PayeeDialog from "@/components/finance/PayeeDialog";
import WalletDialog from "@/components/finance/WalletDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/_app/wallets")({
  head: () => ({ meta: [{ title: "المحافظ والمدفوعات — DzOrder" }] }),
  component: WalletsPage,
});

const HEAD = "px-3 py-2.5 text-right text-[11.5px] font-semibold text-muted-foreground";

const WALLET_TYPE = { cash: "نقداً", bank: "بنك", ccp: "CCP", baridimob: "BaridiMob" };

const CATEGORY_LABEL = {
  sale_collection: "تحصيل مبيعات",
  courier_collection: "تحصيل شركة توصيل",
  payee_payment: "دفع لمستفيد",
  transfer: "تحويل",
  expense: "مصروف",
  capital_in: "ضخ رأس مال",
  adjustment: "تسوية",
  other: "أخرى",
};

const PAYEE_LABEL = { agent: "وكيل", marketer: "مسوّق", supplier: "مورد", driver: "سائق", other: "أخرى" };

function WalletsPage() {
  const { data, isLoading, refetch } = useQuery({ queryKey: ["wallets"], queryFn: () => getWalletsWorkspace() });
  const [txOpen, setTxOpen] = useState(false);
  const [txWallet, setTxWallet] = useState("");
  const [transferOpen, setTransferOpen] = useState(false);
  const [payeeOpen, setPayeeOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="grid place-items-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!data) {
    return <EmptyState icon={WalletIcon} title="أنشئ متجرك أولاً" description="المحافظ مرتبطة بمتجرك." />;
  }

  const { moneyNow, wallets, couriers, payees, transactions } = data;

  const openTransaction = (walletId) => {
    setTxWallet(walletId || wallets.find((wallet) => wallet.is_default)?.id || wallets[0]?.id || "");
    setTxOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="المحافظ والمدفوعات"
        description="أموالك الآن: نقداً، عند شركات التوصيل، في الطريق، وفي المخزون — مع تسجيل التحصيل والدفع للمستفيدين."
        action={
          <>
            <Button
              variant="outline"
              className="h-10 gap-2 text-[12.5px]"
              onClick={() => setTransferOpen(true)}
              disabled={wallets.length < 2}
              title={wallets.length < 2 ? "أضف محفظة ثانية للتحويل بين المحافظ" : undefined}
            >
              <ArrowLeftRight className="h-4 w-4" /> تحويل
            </Button>
            <Button className="h-10 gap-2" onClick={() => openTransaction()}>
              <Plus className="h-4 w-4" /> حركة
            </Button>
          </>
        }
      />

      <KpiRow
        items={[
          { label: "نقداً في المحافظ", value: formatMoney(moneyNow.cash), hint: `${wallets.length} محفظة` },
          { label: "عند شركات التوصيل", value: formatMoney(moneyNow.atCourier), hint: "محصّل ولم يُحوَّل" },
          { label: "في الطريق", value: formatMoney(moneyNow.onRoad), hint: "شحنات لم تُسلّم بعد" },
          { label: "رأس المال المتداول", value: formatMoney(moneyNow.workingCapital), hint: `مخزون ${formatMoney(moneyNow.inventory)}` },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Panel>
          <PanelHeader
            title="المحافظ"
            description="الرصيد = افتتاحي + إيداعات − مصاريف − تحويلات خارجة + تحويلات داخلة"
            action={
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-[12px]" onClick={() => setWalletOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> محفظة
              </Button>
            }
          />
          <div className="grid gap-2 p-3 sm:grid-cols-2">
            {wallets.map((wallet) => (
              <div key={wallet.id} className="rounded-lg border border-border bg-paper-2/40 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-foreground">{wallet.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {WALLET_TYPE[wallet.type] || wallet.type}
                      {wallet.is_default ? " · افتراضية" : ""}
                    </p>
                  </div>
                  <Banknote className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                </div>
                <p className={cn("num mt-2 text-[18px] font-bold", wallet.balance >= 0 ? "text-foreground" : "text-destructive")}>
                  {formatMoney(wallet.balance)}
                </p>
                <div className="mt-2">
                  <Button variant="outline" size="sm" className="h-7 px-2 text-[11.5px]" onClick={() => openTransaction(wallet.id)}>
                    إضافة / صرف
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="عند شركات التوصيل" description="سجّل التحصيل عندما يصل المال إلى محفظتك" />
          {couriers.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-6 text-[12.5px] text-muted-foreground">
              <Truck className="h-4 w-4" /> لا شحنات مسلّمة بعد.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {couriers.map((courier) => (
                <li key={courier.company} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium text-foreground">{courier.company}</p>
                    <p className="num text-[11px] text-muted-foreground">
                      تحصيل {formatMoney(courier.cod)} · محوّل {formatMoney(courier.transferred)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="num text-[12.5px] font-semibold text-foreground">{formatMoney(courier.balance)}</span>
                    <Button size="sm" className="h-7 px-2 text-[11.5px]" onClick={() => openTransaction()} disabled={courier.balance <= 0}>
                      تسجيل تحصيل
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel>
          <PanelHeader
            title="حركات المحافظ"
            description="آخر 500 حركة"
            action={
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-[12px]"
                onClick={() =>
                  downloadCsv(
                    "wallet-transactions.csv",
                    transactions.map((tx) => [
                      tx.tx_date,
                      tx.wallet_name,
                      tx.direction === "in" ? "إيداع" : tx.direction === "out" ? "صرف" : "تحويل",
                      CATEGORY_LABEL[tx.category] || tx.category,
                      tx.amount,
                      tx.payee_name,
                      tx.transfer_wallet_name,
                      tx.reference,
                      tx.note,
                    ]),
                    ["التاريخ", "المحفظة", "الاتجاه", "الفئة", "المبلغ", "المستفيد", "إلى محفظة", "المرجع", "ملاحظة"],
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            }
          />
          {transactions.length === 0 ? (
            <EmptyState
              icon={WalletIcon}
              title="لا حركات بعد"
              description="سجّل تحصيلاً من شركة توصيل أو أضف رأس مال ليبدأ الرصيد."
              action={
                <Button onClick={() => openTransaction()} className="gap-2">
                  <Plus className="h-4 w-4" /> حركة جديدة
                </Button>
              }
            />
          ) : (
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 border-b border-border bg-paper-2">
                  <tr>
                    <th className={HEAD}>التاريخ</th>
                    <th className={HEAD}>المحفظة</th>
                    <th className={HEAD}>الفئة</th>
                    <th className={HEAD}>المبلغ</th>
                    <th className={HEAD}>التفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-paper-2/70">
                      <td className="num whitespace-nowrap px-3 py-2 text-[11.5px] text-muted-foreground">{formatDate(tx.tx_date)}</td>
                      <td className="px-3 py-2 text-[12px] text-foreground">{tx.wallet_name || "—"}</td>
                      <td className="px-3 py-2 text-[12px] text-muted-foreground">
                        {CATEGORY_LABEL[tx.category] || tx.category}
                        {tx.direction === "transfer" && tx.transfer_wallet_name ? ` → ${tx.transfer_wallet_name}` : ""}
                      </td>
                      <td
                        className={cn(
                          "num whitespace-nowrap px-3 py-2 text-[12.5px] font-semibold",
                          tx.direction === "in" ? "text-accent-foreground" : "text-destructive",
                        )}
                      >
                        {tx.direction === "in" ? "+" : "−"}
                        {formatMoney(tx.amount)}
                      </td>
                      <td className="px-3 py-2 text-[11.5px] text-muted-foreground">{tx.payee_name || tx.reference || tx.note || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHeader
              title="المستفيدون"
              description="وكلاء، مسوّقون، موردون — تُدفع لهم من المحافظ"
              action={
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-[12px]" onClick={() => setPayeeOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> مستفيد
                </Button>
              }
            />
            {payees.length === 0 ? (
              <div className="flex items-center gap-2 px-4 py-6 text-[12.5px] text-muted-foreground">
                <Users className="h-4 w-4" /> لا مستفيدين مسجّلين.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {payees.map((payee) => (
                  <li key={payee.id} className="px-4 py-2.5">
                    <p className="truncate text-[12.5px] font-medium text-foreground">{payee.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {PAYEE_LABEL[payee.type] || payee.type}
                      {payee.phone ? ` · ${payee.phone}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel>
            <PanelHeader title="المخزون ورأس المال" description="قيمة المخزون بسعر الشراء" />
            <div className="space-y-2 p-4 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Package className="h-3.5 w-3.5" /> قيمة المخزون
                </span>
                <span className="num font-semibold text-foreground">{formatMoney(moneyNow.inventory)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Truck className="h-3.5 w-3.5" /> في الطريق
                </span>
                <span className="num font-semibold text-foreground">{formatMoney(moneyNow.onRoad)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2">
                <span className="font-semibold text-foreground">إجمالي أموالك</span>
                <span className="num font-bold text-foreground">{formatMoney(moneyNow.total)}</span>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <WalletTxDialog
        open={txOpen}
        onOpenChange={setTxOpen}
        wallets={wallets}
        payees={payees}
        walletId={txWallet}
        onSaved={refetch}
      />
      <TransferDialog open={transferOpen} onOpenChange={setTransferOpen} wallets={wallets} onSaved={refetch} />
      <PayeeDialog open={payeeOpen} onOpenChange={setPayeeOpen} onSaved={refetch} />
      <WalletDialog open={walletOpen} onOpenChange={setWalletOpen} onSaved={refetch} />
    </div>
  );
}