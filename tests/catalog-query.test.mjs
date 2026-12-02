import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const {
  buildCatalogHref,
  countActiveFilters,
  getActiveFilterChips,
  getPaginationWindow,
  hasNonPaginationFilters,
  parseCatalogSearchParams,
  toProductsApiParams,
} = await import("../src/lib/catalog-query.ts");

const sampleCategories = [
  {
    id: "c1",
    name: "Gemstones",
    slug: "gemstones",
    description: null,
    imageUrl: null,
    sortOrder: 1,
    productCount: 3,
    seo: { title: null, description: null },
    subcategories: [
      {
        id: "c1-sub",
        parentId: "c1",
        name: "Yellow Sapphire",
        slug: "yellow-sapphire",
        description: null,
        imageUrl: null,
        sortOrder: 1,
        productCount: 1,
        seo: { title: null, description: null },
      },
    ],
  },
  {
    id: "c2",
    name: "Rudraksha",
    slug: "rudraksha",
    description: null,
    imageUrl: null,
    sortOrder: 2,
    productCount: 2,
    seo: { title: null, description: null },
    subcategories: [],
  },
];

describe("parseCatalogSearchParams", () => {
  it("parses valid query parameters cleanly and normalizes inverted prices", () => {
    const state = parseCatalogSearchParams({
      page: ["2", "9"],
      q: "  Neelam Sapphire  ",
      category: "Gemstones",
      productType: "variant",
      inStock: "true",
      onSale: "true",
      featured: "false",
      minPrice: "5000",
      maxPrice: "1000",
      sort: "price_asc",
    });

    assert.equal(state.page, 2);
    assert.equal(state.q, "Neelam Sapphire");
    assert.equal(state.category, "gemstones");
    assert.equal(state.productType, "variant");
    assert.equal(state.inStock, true);
    assert.equal(state.onSale, true);
    assert.equal(state.featured, undefined);
    assert.equal(state.minPrice, 1000);
    assert.equal(state.maxPrice, 5000);
    assert.equal(state.sort, "price_asc");
  });

  it("ignores invalid page, slug, sort, negative prices, and honors lockedCategorySlug", () => {
    const state = parseCatalogSearchParams(
      {
        page: "-3",
        search: "Malas",
        category: "../../bad slug!",
        productType: "digital",
        minPrice: "-50",
        maxPrice: "abc",
        sort: "rating_desc",
      },
      { lockedCategorySlug: "rudraksha" }
    );

    assert.equal(state.page, 1);
    assert.equal(state.q, "Malas");
    assert.equal(state.category, "rudraksha");
    assert.equal(state.productType, undefined);
    assert.equal(state.minPrice, undefined);
    assert.equal(state.maxPrice, undefined);
    assert.equal(state.sort, "newest");
  });
});

describe("buildCatalogHref & toProductsApiParams", () => {
  it("omits default params, omits locked categories, and resets page on filter updates", () => {
    const state = parseCatalogSearchParams({
      page: "3",
      category: "rudraksha",
      inStock: "true",
      sort: "featured",
    });

    const filteredHref = buildCatalogHref("/products", state, {
      onSale: true,
    });
    assert.equal(
      filteredHref,
      "/products?category=rudraksha&inStock=true&onSale=true&sort=featured"
    );

    const pagedHref = buildCatalogHref("/products", state, { page: 4 });
    assert.equal(
      pagedHref,
      "/products?category=rudraksha&inStock=true&sort=featured&page=4"
    );

    const lockedHref = buildCatalogHref(
      "/categories/rudraksha",
      parseCatalogSearchParams(
        { inStock: "true", sort: "newest" },
        { lockedCategorySlug: "rudraksha" }
      ),
      { sort: "price_desc" },
      { lockedCategorySlug: "rudraksha" }
    );
    assert.equal(lockedHref, "/categories/rudraksha?inStock=true&sort=price_desc");

    const apiParams = toProductsApiParams(state, 12);
    assert.deepEqual(apiParams, {
      country: "US",
      page: 3,
      limit: 12,
      q: undefined,
      category: "rudraksha",
      productType: undefined,
      featured: undefined,
      bestSeller: undefined,
      inStock: true,
      onSale: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      sort: "featured",
    });

    assert.equal(toProductsApiParams(state, 12, "IN").country, "IN");

    const bestSellerState = parseCatalogSearchParams({
      bestSeller: "true",
      sort: "best_seller",
    });
    assert.equal(bestSellerState.bestSeller, true);
    assert.equal(bestSellerState.sort, "best_seller");
    assert.equal(
      buildCatalogHref("/products", bestSellerState),
      "/products?bestSeller=true&sort=best_seller"
    );
    assert.equal(
      getActiveFilterChips(bestSellerState, sampleCategories, {
        basePath: "/products",
      })[0]?.label,
      "Best Sellers"
    );
  });
});

describe("getActiveFilterChips & hasNonPaginationFilters", () => {
  it("builds removable filter chips with nested category labels", () => {
    const state = parseCatalogSearchParams({
      q: "Pukhraj",
      category: "yellow-sapphire",
      inStock: "true",
      maxPrice: "1000",
    });

    assert.equal(countActiveFilters(state), 4);
    assert.equal(
      countActiveFilters(state, { excludeSearch: true }),
      3
    );
    assert.equal(hasNonPaginationFilters(state), true);

    const chips = getActiveFilterChips(state, sampleCategories, {
      basePath: "/in/products",
      country: "IN",
    });

    assert.equal(chips.length, 4);
    assert.equal(chips[0]?.label, 'Search: "Pukhraj"');
    assert.equal(chips[1]?.label, "Category: Yellow Sapphire");
    assert.equal(chips[2]?.label, "Under ₹1,000");
    assert.equal(chips[3]?.label, "In Stock Only");
    assert.equal(
      chips[3]?.removeHref,
      "/in/products?q=Pukhraj&category=yellow-sapphire&maxPrice=1000"
    );

    const usChips = getActiveFilterChips(
      parseCatalogSearchParams({ minPrice: "25", maxPrice: "75" }),
      sampleCategories,
      { basePath: "/us/products" }
    );
    assert.equal(usChips[0]?.label, "$25 – $75");
  });
});

describe("getPaginationWindow", () => {
  it("computes full windows for small counts and compact ellipsis windows for larger counts", () => {
    assert.deepEqual(getPaginationWindow(1, 1), []);
    assert.deepEqual(getPaginationWindow(2, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(getPaginationWindow(1, 10), [1, 2, "ellipsis", 10]);
    assert.deepEqual(getPaginationWindow(5, 10), [
      1,
      "ellipsis",
      4,
      5,
      6,
      "ellipsis",
      10,
    ]);
    assert.deepEqual(getPaginationWindow(10, 10), [1, "ellipsis", 9, 10]);
  });
});
