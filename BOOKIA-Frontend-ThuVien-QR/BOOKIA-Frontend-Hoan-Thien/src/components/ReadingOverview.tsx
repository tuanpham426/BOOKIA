import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, Bookmark, CalendarDays } from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import { daysUntil } from "../domain/rules.mjs";
import { formatDate } from "./UI";

export default function ReadingOverview() {
  const s = useLibrary();
  const active = s.mine.filter(l => l.status !== "RETURNED");
  const next = [...active].sort((a,b) => a.dueDate.localeCompare(b.dueDate))[0];
  return <section className="reading-overview" aria-label="Góc đọc của bạn">
    <div className="reading-welcome"><span className="eyebrow">GÓC ĐỌC CỦA BẠN</span>
      <h2>{s.account ? `Chào ${s.account.fullName.trim().split(" ").at(-1)}, đọc gì hôm nay?` : "Cuốn sách tiếp theo đang chờ bạn."}</h2>
      <p>{s.account ? "Một chút thời gian cho những trang sách yêu thích." : "Khám phá bộ sưu tập và bắt đầu hành trình đọc."}</p>
    </div>
    <div className="reading-shortcuts">
      <Link to="/library"><BookOpen size={20}/><span><strong>{s.loansError || s.loansLoading ? "—" : active.length}</strong>Đang mượn</span><ArrowUpRight size={16}/></Link>
      <Link to="/saved"><Bookmark size={20}/><span><strong>{s.savedIds.length}</strong>Sách đã lưu</span><ArrowUpRight size={16}/></Link>
      <Link to={next ? `/loans/${next.id}` : "/explore"} className={next && daysUntil(next.dueDate) < 0 ? "reading-overdue" : ""}><CalendarDays size={20}/><span><strong>{next ? formatDate(next.dueDate) : "Chọn một cuốn"}</strong>{next ? daysUntil(next.dueDate) < 0 ? "Có sách cần trả" : "Hạn trả gần nhất" : "Khám phá hôm nay"}</span><ArrowUpRight size={16}/></Link>
    </div>
  </section>;
}
