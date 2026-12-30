import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Headphones, ShieldCheck, Truck, Zap, RotateCcw } from "lucide-react";
import hero from "../../assets/user/home-stem-hero.jpg";
import { useCategoryGroups } from "../../components/user/shop/categoryGroups";
import ProductRail from "../../components/user/shop/ProductRail";
import ScrollLoader from "../../components/user/shop/ScrollLoader";
import { HOTLINE, HOTLINE_TEL } from "../../components/user/shop/shopUtils";
import { useSEO } from "../../hooks/useSEO";
import useViewedProducts from "../../hooks/useViewedProducts";
import { fetchAllProductsApi, fetchHomeProductsApi } from "../../services/Product";
import { getHomeDataUltraFast } from "../../services/promotion";

const services = [
    { icon: ShieldCheck, title: "Hàng chính hãng", detail: "Bảo hành theo nhà sản xuất", to: "/warrantypolicy" },
    { icon: Truck, title: "Giao hàng toàn quốc", detail: "Xem chính sách vận chuyển", to: "/ShippingPolicyPage" },
    { icon: RotateCcw, title: "Đổi trả dễ dàng", detail: "Xem chính sách đổi trả", to: "/ReturnPolicyPage" },
    { icon: Headphones, title: "Tư vấn miễn phí", detail: HOTLINE, to: HOTLINE_TEL },
];

/** Đếm ngược tới thời điểm kết thúc khuyến mãi (chỉ hiện khi BE có ngày kết thúc thật). */
function Countdown({ end }) {
    const target = end ? new Date(end).getTime() : NaN;
    const [now, setNow] = useState(Date.now());
    useEffect(() => {
        if (!Number.isFinite(target)) return undefined;
        const t = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(t);
    }, [target]);
    const left = target - now;
    if (!Number.isFinite(left) || left <= 0) return null;
    const d = Math.floor(left / 86400000);
    const [h, m, s] = [left / 3600000 % 24, left / 60000 % 60, left / 1000 % 60].map((x) => String(Math.floor(x)).padStart(2, "0"));
    return (
        <div className="ks-countdown" aria-label="Thời gian còn lại">
            <span>Kết thúc sau</span>
            {d > 0 && <b>{d} ngày</b>}<b>{h}</b>:<b>{m}</b>:<b>{s}</b>
        </div>
    );
}

function SectionHead({ title, to, children }) {
    return (
        <div className="ks-section-head">
            <h2>{title}</h2>
            {children}
            {to && <Link to={to} className="ks-more">Xem tất cả <ChevronRight size={16} /></Link>}
        </div>
    );
}

function CategorySection({ group }) {
    const [near, setNear] = useState(false);
    const [products, setProducts] = useState(null);
    const categoryId = group.rootIds.join(",");

    useEffect(() => {
        if (!near || !categoryId) return;
        const controller = new AbortController();
        fetchAllProductsApi({ category_id: categoryId, limit: 12, sort: "newest" }, controller.signal)
            .then((res) => setProducts(Array.isArray(res?.data) ? res.data.slice(0, 12) : []))
            .catch(() => { if (!controller.signal.aborted) setProducts([]); });
        return () => controller.abort();
    }, [near, categoryId]);

    if ((!categoryId && !group.loading) || products?.length === 0) return null;
    return (
        <section className="ks-box ks-category-section" aria-label={group.name}>
            {categoryId && !near && <ScrollLoader onReach={() => setNear(true)} />}
            <SectionHead title={group.name} to={group.to} />
            <ProductRail products={products ?? []} loading={!products} label={group.name} />
        </section>
    );
}

export default function Home() {
    const groups = useCategoryGroups();
    const [home, setHome] = useState(null);
    const [failed, setFailed] = useState(false);
    const [reload, setReload] = useState(0);
    const [promotions, setPromotions] = useState([]);
    const [promoTab, setPromoTab] = useState(0);
    const [tab, setTab] = useState("featured");
    const viewed = useViewedProducts();

    useSEO({
        title: "KIDOEDU",
        description: "KIDO EDU cung cấp giải pháp công nghệ, thiết bị giáo dục, chuyển đổi số toàn diện cho trường học và doanh nghiệp.",
        canonical: "https://kidoedu.edu.vn/",
    });

    useEffect(() => {
        let active = true;
        getHomeDataUltraFast().then((d) => {
            if (active && Array.isArray(d)) setPromotions(d.filter((p) => p.products?.length));
        }).catch(() => { });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        let active = true;
        fetchHomeProductsApi()
            .then((d) => active && setHome(d ?? {}))
            .catch(() => active && setFailed(true));
        return () => { active = false; };
    }, [reload]);

    const loading = !home && !failed;

    const deals = useMemo(() => {
        if (promotions.length) return promotions;
        const list = home?.promotionProducts ?? [];
        return list.length ? [{ id: "promo", name: "Đang giảm giá", products: list }] : [];
    }, [promotions, home]);
    const deal = deals[Math.min(promoTab, deals.length - 1)];

    const tabs = [
        { key: "featured", label: "Nổi bật", list: home?.featuredProducts ?? [], to: "/featuredproducts" },
        { key: "new", label: "Mới về", list: home?.newProducts ?? [], to: "/newproduct" },
    ];
    const current = tabs.find((t) => t.key === tab);

    return (
        <main className="ks-page ks-home">
            <div className="ks-container">
                <h1 className="visually-hidden">KIDO EDU – Thiết bị giáo dục, công nghệ và chuyển đổi số</h1>

                <section className="ks-hero" aria-labelledby="home-hero">
                    <div>
                        <p className="ks-eyebrow">Công nghệ giáo dục</p>
                        <p className="ks-hero-title" id="home-hero">Thiết bị cho lớp học <span>hiện đại</span></p>
                        <Link to="/store" className="ks-btn ks-btn-primary">Mua sắm ngay <ChevronRight size={18} /></Link>
                    </div>
                    <img src={hero} alt="Học sinh lắp ráp robot trong lớp học STEM" width="1250" height="937" fetchPriority="high" />
                </section>

                {/* Khuyến mãi online */}
                {deal && (
                    <section className="ks-deals" aria-labelledby="home-deals">
                        <div className="ks-deals-head">
                            <h2 id="home-deals"><Zap size={24} aria-hidden="true" /> Khuyến mãi Online</h2>
                            <Countdown end={deal.endDate ?? deal.endAt ?? deal.end_date} />
                        </div>
                        {deals.length > 1 && (
                            <div className="ks-deals-tabs" role="tablist">
                                {deals.map((p, i) => (
                                    <button key={p.id ?? p.name} type="button" role="tab" aria-selected={i === promoTab}
                                        onClick={() => setPromoTab(i)}>{p.name}</button>
                                ))}
                            </div>
                        )}
                        <ProductRail products={deal.products} label={deal.name} />
                        <div className="ks-deals-foot">
                            <Link to="/store?discount=1" className="ks-btn ks-btn-light">Xem tất cả khuyến mãi <ChevronRight size={16} /></Link>
                        </div>
                    </section>
                )}

                {groups.map((group) => <CategorySection key={group.key} group={group} />)}

                {/* Gợi ý theo tab */}
                <section className="ks-box" aria-labelledby="home-suggest">
                    <SectionHead title={<span id="home-suggest">Gợi ý cho bạn</span>} to={current.to}>
                        <div className="ks-tabs" role="tablist">
                            {tabs.map((t) => (
                                <button key={t.key} type="button" role="tab" aria-selected={t.key === tab} onClick={() => setTab(t.key)}>
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </SectionHead>
                    {failed ? (
                        <div className="ks-empty">
                            <p>Không thể tải sản phẩm lúc này.</p>
                            <button type="button" className="ks-btn ks-btn-outline" onClick={() => { setFailed(false); setReload((r) => r + 1); }}>Thử lại</button>
                        </div>
                    ) : loading || current.list.length ? (
                        <ProductRail key={tab} products={current.list} loading={loading} label={current.label} />
                    ) : (
                        <div className="ks-empty"><p>Chưa có sản phẩm trong mục này.</p></div>
                    )}
                </section>

                {viewed.length > 0 && (
                    <section className="ks-box" aria-labelledby="home-viewed">
                        <SectionHead title={<span id="home-viewed">Sản phẩm bạn đã xem</span>} />
                        <ProductRail products={viewed} label="Sản phẩm đã xem" />
                    </section>
                )}

                <ul className="ks-services" aria-label="Cam kết của KIDO EDU">
                    {services.map(({ icon: Icon, title, detail, to }) => {
                        const body = <><Icon size={28} aria-hidden="true" /><span><strong>{title}</strong><small>{detail}</small></span></>;
                        return <li key={title}>{to.startsWith("tel:") ? <a href={to}>{body}</a> : <Link to={to}>{body}</Link>}</li>;
                    })}
                </ul>
            </div>
        </main>
    );
}
