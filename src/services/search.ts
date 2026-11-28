
import { productsApi, type Product } from "./products";
import { customersApi, type Customer } from "./customers";
import { ordersApi } from "./orders";

export type Role = "mteja" | "muuzaji" | "mmiliki";

export type SearchType = "bidhaa" | "mteja" | "order" | "page";

export interface SearchResult {
  type: SearchType;
  title: string;
  subtitle: string;
  route: string;
  Icon?: any;
}

export interface SearchOptions {
  limit?: number;
  store?: string;
  role: Role;
  scope?: SearchType[];
}

interface RolePage {
  label: string;
  route: string;
  keywords?: string[];
}

// Kurasa zinazopatikana kwa kila role.
// Routes hizi zimetokana na Sidebar.tsx yako.
const ROLE_PAGES: Record<Role, RolePage[]> = {
  mteja: [
    { label: "Nyumbani", route: "/mteja", keywords: ["home", "dashboard"] },
    { label: "Bidhaa", route: "/mteja/bidhaa", keywords: ["products", "stock"] },
    { label: "Quotation", route: "/mteja/quotation", keywords: ["quote", "bei"] },
    { label: "Deni Langu", route: "/mteja/deni", keywords: ["debt", "madeni"] },
    { label: "Order Zangu", route: "/mteja/orders", keywords: ["orders", "maagizo"] },
    { label: "Wasifu", route: "/mteja/profile", keywords: ["profile", "account"] },
    { label: "Mipangilio", route: "/mteja/settings", keywords: ["settings"] },
    { label: "Taarifa", route: "/mteja/notifications", keywords: ["notifications", "ujumbe"] },
  ],

  muuzaji: [
    { label: "POS", route: "/muuzaji", keywords: ["nyumbani", "sales", "mauzo"] },
    { label: "Risiti za Leo", route: "/muuzaji/risiti", keywords: ["receipt", "risiti", "mauzo"] },
    { label: "Pokea Bidhaa", route: "/muuzaji/pokea", keywords: ["receive", "stock", "mzigo"] },
    { label: "Wateja", route: "/muuzaji/wateja", keywords: ["customers", "clients"] },
    { label: "Ripoti za Stoo", route: "/muuzaji/ripoti-bidhaa", keywords: ["inventory", "stock report"] },
    { label: "Store", route: "/muuzaji/store-manage", keywords: ["duka", "store"] },
    { label: "Mshahara Wangu", route: "/muuzaji/mshahara", keywords: ["salary", "malipo"] },
    { label: "Carts Zinazosubiri", route: "/muuzaji/carts", keywords: ["cart", "shopping cart"] },
    { label: "Maombi ya Matumizi", route: "/muuzaji/matumizi", keywords: ["expenses", "matumizi"] },
    { label: "Ripoti za Duka", route: "/muuzaji/ripoti", keywords: ["reports", "report"] },
    { label: "Wasifu", route: "/muuzaji/profile", keywords: ["profile", "account"] },
    { label: "Mipangilio", route: "/muuzaji/settings", keywords: ["settings"] },
    { label: "Taarifa", route: "/muuzaji/notifications", keywords: ["notifications", "ujumbe"] },
  ],

  mmiliki: [
    { label: "Dashboard", route: "/mmiliki", keywords: ["home", "nyumbani"] },
    { label: "Maduka", route: "/mmiliki/maduka", keywords: ["stores", "shops"] },
    { label: "Watumiaji", route: "/mmiliki/users", keywords: ["users", "accounts"] },
    { label: "Wafanyakazi", route: "/mmiliki/wafanyakazi", keywords: ["employees", "staff"] },
    { label: "Faida/Hasara", route: "/mmiliki/faida", keywords: ["profit", "loss"] },
    { label: "Mauzo na Faida", route: "/mmiliki/mauzo", keywords: ["sales", "revenue"] },
    { label: "Ripoti za Bidhaa", route: "/mmiliki/ripoti-bidhaa", keywords: ["products", "stock report"] },
    { label: "Mishahara", route: "/mmiliki/mishahara", keywords: ["salary", "payroll"] },
    { label: "Zaka & Sadaka", route: "/mmiliki/zaka", keywords: ["zakat", "sadaka"] },
    { label: "Ingiza Vifaa", route: "/mmiliki/uingiza", keywords: ["bidhaa", "products", "inventory"] },
    { label: "Wateja", route: "/mmiliki/wateja", keywords: ["customers", "clients"] },
    { label: "Order Zote", route: "/mmiliki/orders", keywords: ["orders", "maagizo"] },
    { label: "Maombi ya Matumizi", route: "/mmiliki/matumizi", keywords: ["expenses"] },
    { label: "Store", route: "/mmiliki/store-manage", keywords: ["duka", "store"] },
    { label: "Safirisha bidhaa", route: "/mmiliki/safirisha", keywords: ["transfer", "delivery", "usafirishaji"] },
    { label: "Ripoti & Documents", route: "/mmiliki/ripoti", keywords: ["reports", "documents"] },
    { label: "Taarifa", route: "/mmiliki/notifications", keywords: ["notifications", "ujumbe"] },
    { label: "Wasifu", route: "/mmiliki/profile", keywords: ["profile", "account"] },
    { label: "Mipangilio", route: "/mmiliki/settings", keywords: ["settings"] },
  ],
};

const normalize = (value: unknown): string =>
  String(value ?? "").trim().toLowerCase();

const money = (value: unknown): string =>
  Number.parseFloat(String(value ?? 0)).toLocaleString("en-US");

export async function searchEverything(
  query: string,
  options: SearchOptions
): Promise<SearchResult[]> {
  const q = normalize(query);

  if (!q) return [];

  const {
    limit = 5,
    store,
    role,
    scope,
  } = options;

  const shouldSearch = (type: SearchType) =>
    !scope || scope.includes(type);

  try {
    const [products, customers, orders] = await Promise.all([
      shouldSearch("bidhaa")
        ? productsApi.list().catch(() => [] as Product[])
        : Promise.resolve([] as Product[]),

      shouldSearch("mteja") && role !== "mteja"
        ? customersApi.list().catch(() => [] as Customer[])
        : Promise.resolve([] as Customer[]),

      shouldSearch("order")
        ? ordersApi.list().catch(() => [] as any[])
        : Promise.resolve([] as any[]),
    ]);

    const results: SearchResult[] = [];

    // ==========================================================
    // 1. BIDHAA
    // ==========================================================
    if (shouldSearch("bidhaa")) {
      const productRoute =
        role === "mteja"
          ? `/mteja/bidhaa${store ? `?store=${store}` : ""}`
          : role === "muuzaji"
            ? "/muuzaji"
            : "/mmiliki/uingiza";

      products
        .filter((p) => {
          const name = normalize(p.name);
          const sku = normalize(p.sku);

          return name.includes(q) || sku.includes(q);
        })
        .slice(0, limit)
        .forEach((p) => {
          results.push({
            type: "bidhaa",
            title: p.name,
            subtitle: `SKU: ${p.sku} — TZS ${money(p.selling_price)}`,
            route: productRoute,
          });
        });
    }

    // ==========================================================
    // 2. WATEJA
    // ==========================================================
    if (shouldSearch("mteja") && role !== "mteja") {
      const customerRoute =
        role === "muuzaji"
          ? "/muuzaji/wateja"
          : "/mmiliki/wateja";

      customers
        .filter((c) =>
          normalize(c.full_name).includes(q) ||
          normalize(c.phone).includes(q)
        )
        .slice(0, limit)
        .forEach((c) => {
          results.push({
            type: "mteja",
            title: c.full_name,
            subtitle: c.phone,
            route: customerRoute,
          });
        });
    }

    // ==========================================================
    // 3. ORDERS
    // ==========================================================
    if (shouldSearch("order")) {
      const orderRoute =
        role === "mteja"
          ? "/mteja/orders"
          : role === "muuzaji"
            ? "/muuzaji/risiti"
            : "/mmiliki/orders";

      orders
        .filter((o: any) => {
          const id = normalize(o.id);
          const customerName = normalize(o.customer_name);

          return id.includes(q) || customerName.includes(q);
        })
        .slice(0, limit)
        .forEach((o: any) => {
          const id = String(o.id ?? "");

          results.push({
            type: "order",
            title: `Order #${id.slice(0, 8).toUpperCase()}`,
            subtitle: `${o.customer_name || "Mteja"} — TZS ${money(o.total)}`,
            route: orderRoute,
          });
        });
    }

    // ==========================================================
    // 4. PAGES ZA ROLE HUSIKA
    // ==========================================================
    if (shouldSearch("page")) {
      ROLE_PAGES[role]
        .filter((page) => {
          const searchableText = [
            page.label,
            page.route,
            ...(page.keywords || []),
          ]
            .map(normalize)
            .join(" ");

          return searchableText.includes(q);
        })
        .slice(0, limit)
        .forEach((page) => {
          results.push({
            type: "page",
            title: page.label,
            subtitle: `Ukurasa wa ${role}`,
            route: page.route,
          });
        });
    }

    return results.slice(0, 15);
  } catch (error) {
    console.error("Global search error:", error);
    return [];
  }
}
