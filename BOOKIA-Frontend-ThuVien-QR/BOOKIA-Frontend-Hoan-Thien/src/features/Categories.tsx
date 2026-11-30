import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Tags, Wallet } from "lucide-react";
import { useLibrary } from "../state/LibraryContext";
import { PRICE_TIERS, priceTierOf } from "../domain/rules.mjs";
import { Empty, Heading, Skeletons, Stat, money } from "../components/UI";

/** Phân loại kho sách theo thể loại và khoảng giá (tổng hợp từ danh sách sách đã tải). */
export default function Categories() {
  const s = useLibrary();
  const books = s.books;

  if (s.loading) return <Skeletons />;

  const names: string[] = Array.from(new Set(books.map((b) => b.category))).filter(Boolean);
  const groups = names
    .map((name) => {
      const list = books.filter((b) => b.category === name);
      const prices = list.map((b) => b.price);
      return {
        name,
        titles: list.length,
        copies: list.reduce((sum, b) => sum + (b.totalCopies ?? 0), 0),
        available: list.reduce((sum, b) => sum + (b.availableCopies ?? 0), 0),
        min: Math.min(...prices),
        max: Math.max(...prices),
        avg: prices.reduce((a, b) => a + b, 0) / prices.length,
      };
    })
    .sort((a, b) => b.titles - a.titles);

  const tiers = PRICE_TIERS.map((tier) => ({
    ...tier,
    count: books.filter((b) => priceTierOf(b.price) === tier.id).length,
  }));
  const largest = Math.max(1, ...tiers.map((t) => t.count));
  const average = books.length
    ? books.reduce((sum, b) => sum + b.price, 0) / books.length
    : 0;

  return (
    <>
      <Heading
        eyebrow="Quản lý kho sách"
        title="Thể loại & khoảng giá"
        subtitle="Phân loại đầu sách theo thể loại và giá để định giá phí mượn và sắp xếp kệ."
        action={
          <Link className="primary" to="/admin/books">
            Quản lý sách
            <ArrowRight size={16} />
          </Link>
        }
      />
      <div className="stat-grid three">
        <Stat icon={<BookOpen size={22} />} label="Đầu sách" value={books.length} tone="purple" />
        <Stat icon={<Tags size={22} />} label="Thể loại" value={groups.length} tone="green" />
        <Stat icon={<Wallet size={22} />} label="Giá bìa trung bình" value={money(Math.round(average))} tone="amber" />
      </div>

      {books.length === 0 ? (
        <Empty
          title="Chưa có sách để phân loại"
          text="Thêm sách trong mục Quản lý sách, bảng phân loại sẽ tự cập nhật."
        />
      ) : (
        <div className="category-layout">
          <section className="panel">
            <h3>Theo thể loại</h3>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Thể loại</th>
                    <th>Đầu sách</th>
                    <th>Bản sách (còn / tổng)</th>
                    <th>Giá thấp – cao</th>
                    <th>Trung bình</th>
                    <th>
                      <span className="sr-only">Xem</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((g) => (
                    <tr key={g.name}>
                      <td>
                        <span className="category-pill">{g.name}</span>
                      </td>
                      <td>{g.titles}</td>
                      <td>{g.copies ? `${g.available} / ${g.copies}` : "—"}</td>
                      <td>
                        {money(g.min)}
                        {g.max !== g.min && <> – {money(g.max)}</>}
                      </td>
                      <td>{money(Math.round(g.avg))}</td>
                      <td>
                        <Link
                          className="text-button"
                          to={"/admin/books?category=" + encodeURIComponent(g.name)}
                        >
                          Xem sách
                          <ArrowRight size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <h3>Theo khoảng giá</h3>
            <ul className="tier-list">
              {tiers.map((tier) => (
                <li key={tier.id}>
                  <Link to={"/admin/books?price=" + tier.id}>
                    <span>{tier.label}</span>
                    <b>{tier.count} đầu sách</b>
                    <i style={{ width: `${(tier.count / largest) * 100}%` }} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
