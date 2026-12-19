import { delegateConfig } from "@/lib/delegate/config";
import ds from "./delegate.module.css";

const inr = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** Delegate pass fee (per person). */
export function FeeLedger({ total = true }: { total?: boolean }) {
  const payable = delegateConfig.fees.standard;
  return (
    <div className={ds.feeLedger}>
      <div className={ds.feeRow}>
        <span>Delegate pass</span>
        <b>{inr(payable)}</b>
      </div>
      {total && (
        <div className={`${ds.feeRow} ${ds.feeTotal}`}>
          <span>Total payable</span>
          <b>{inr(payable)}</b>
        </div>
      )}
      <p className={ds.feeHint}>Incl. convenience fee &amp; GST</p>
    </div>
  );
}
