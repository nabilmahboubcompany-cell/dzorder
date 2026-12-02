import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** شريط عدم الاتصال — يظهر أعلى الصفحة عند فقد الشبكة فقط. */
export default function OfflineBar() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div role="status" className="sticky top-0 z-[60] flex items-center justify-center gap-2 bg-warning px-4 py-2 text-[12.5px] font-medium text-white">
      <WifiOff className="h-4 w-4" />
      لا يوجد اتصال بالإنترنت — تُعرض آخر بيانات محمّلة، والحفظ معطّل حتى يعود الاتصال.
    </div>
  );
}