import { Catalogue } from "./catalogue";
import {
  OrderLine,
  Product,
  ProductSummary,
  REJECT_REASONS,
  Reject,
  RejectReason,
  StoreSummary,
  Summary,
  TotalsLineReaded,
} from "./types";

interface StoreAccumulator {
  storeId: string;
  file: string;
  linesAccepted: number;
  linesRejected: number;
  rejectsByReason: Record<RejectReason, number>;
  orderIds: Set<string>;
  units: number;
  revenuePiastres: number;
  firstOrderAt: string | null;
  lastOrderAt: string | null;
}

interface ProductAccumulator {
  productCode: string;
  name: string;
  category: string;
  units: number;
  revenuePiastres: number;
  unitsByStore: Map<string, number>;
}

function createEmptyRejectCounts(): Record<RejectReason, number> {
  return REJECT_REASONS.reduce(
    (acc, reason) => {
      acc[reason] = 0;
      return acc;
    },
    {} as Record<RejectReason, number>,
  );
}

function piastresToEgp(piastres: number): number {
  return Math.round(piastres) / 100;
}

/**
 * Collects validated order lines and rejects across all store files,
 * aggregates metrics in integer piastres, and builds the final Summary.
 */
export class SummaryBuilder {
  private readonly catalogue: Catalogue;
  private readonly stores = new Map<string, StoreAccumulator>();
  private readonly products = new Map<string, ProductAccumulator>();
  private readonly allRejects: Reject[] = [];

  constructor(catalogue: Catalogue) {
    this.catalogue = catalogue;
  }

  /**
   * Registers a store file and accumulates all its accepted lines and rejects.
   */
  public addFileResult(
    storeId: string,
    file: string,
    accepted: OrderLine[],
    rejects: Reject[],
  ): void {
    const storeAcc = this.getOrCreateStore(storeId, file);

    for (const line of accepted) {
      this.recordAcceptedLine(storeAcc, line);
    }

    for (const reject of rejects) {
      this.recordReject(storeAcc, reject);
    }
  }

  private getOrCreateStore(storeId: string, file: string): StoreAccumulator {
    const existing = this.stores.get(storeId);
    if (existing) {
      return existing;
    }

    const created: StoreAccumulator = {
      storeId,
      file,
      linesAccepted: 0,
      linesRejected: 0,
      rejectsByReason: createEmptyRejectCounts(),
      orderIds: new Set<string>(),
      units: 0,
      revenuePiastres: 0,
      firstOrderAt: null,
      lastOrderAt: null,
    };
    this.stores.set(storeId, created);
    return created;
  }

  private recordAcceptedLine(
    storeAcc: StoreAccumulator,
    line: OrderLine,
  ): void {
    const product = this.catalogue.get(line.productCode);
    const pricePiastres = this.catalogue.priceOf(line.productCode);
    if (!product || pricePiastres === undefined) {
      throw new Error(`Product ${line.productCode} not found in catalogue`);
    }
    if (
      storeAcc.firstOrderAt === null ||
      line.orderedAt < storeAcc.firstOrderAt
    ) {
      storeAcc.firstOrderAt = line.orderedAt;
    }
    if (
      storeAcc.lastOrderAt === null ||
      line.orderedAt > storeAcc.lastOrderAt
    ) {
      storeAcc.lastOrderAt = line.orderedAt;
    }
    const lineRevenuePiastres = line.quantity * pricePiastres;
    storeAcc.linesAccepted += 1;
    storeAcc.orderIds.add(line.orderId);
    storeAcc.revenuePiastres += lineRevenuePiastres;
    storeAcc.units += line.quantity;

    const productAcc = this.products.get(line.productCode);
    if (productAcc === null || productAcc === undefined) {
      const unitsByStore = new Map<string, number>();
      unitsByStore.set(storeAcc.storeId, line.quantity);
      this.products.set(product.productCode, {
        productCode: product.productCode,
        name: product.name,
        category: product.category,
        units: line.quantity,
        revenuePiastres: lineRevenuePiastres,
        unitsByStore: unitsByStore,
      });
    } else {
      productAcc.units += line.quantity;
      productAcc.revenuePiastres += lineRevenuePiastres;
      const prevUnits = productAcc.unitsByStore.get(storeAcc.storeId) ?? 0;
      productAcc.unitsByStore.set(storeAcc.storeId, prevUnits + line.quantity);
    }
  }

  private recordReject(storeAcc: StoreAccumulator, reject: Reject): void {
    this.allRejects.push(reject);
    storeAcc.linesRejected++;
    storeAcc.rejectsByReason[reject.reason] += 1;
  }

  /**
   * Returns all rejects sorted by file name (A–Z), then line number ascending.
   */
  public getSortedRejects(): Reject[] {
    return [...this.allRejects].sort((a, b) => {
      const fileCompare = a.file.localeCompare(b.file);
      return fileCompare !== 0 ? fileCompare : a.lineNumber - b.lineNumber;
    });
  }

  /**
   * Produces the final Summary matching output_format.md.
   */
  public build(): Summary {
    // TODO:
    // 1. Sort store accumulators by storeId (A–Z)
    // 2. Build `inputFiles` sorted A–Z
    // 3. Map each store accumulator to StoreSummary (converting revenuePiastres -> revenueEgp)
    // 4. Aggregate `totals` and top-level `rejectsByReason` across stores using reduce()
    // 5. Filter products (units > 0), sort by revenuePiastres DESC then productCode ASC,
    //    and build each product's `unitsByStore` with EVERY sorted storeId (defaulting to 0)
    // 6. Return the Summary object with generatedAt: new Date().toISOString()

    const stores = [...this.stores.values()].sort((a, b) =>
      a.storeId.localeCompare(b.storeId),
    );
    const inputFiles = stores
      .map((a) => a.file)
      .sort((a, b) => a.localeCompare(b));

    const StoresSummary = stores.map((a): StoreSummary => {
      return {
        storeId: a.storeId,
        file: a.file,
        linesRead: a.linesAccepted + a.linesRejected,
        linesAccepted: a.linesAccepted,
        linesRejected: a.linesRejected,
        rejectsByReason: a.rejectsByReason,
        orders: a.orderIds.size,
        units: a.units,
        revenueEgp: piastresToEgp(a.revenuePiastres),
        firstOrderAt: a.firstOrderAt ?? "",
        lastOrderAt: a.lastOrderAt ?? "",
      };
    });

    const rejectsByReason = stores.reduce((accumulator, store) => {
      REJECT_REASONS.forEach((reason) => {
        accumulator[reason] += store.rejectsByReason[reason];
      });

      return accumulator;
    }, createEmptyRejectCounts());

    const rawTotals = stores.reduce(
      (acc, s) => ({
        linesRead: acc.linesRead + s.linesAccepted + s.linesRejected,
        linesAccepted: acc.linesAccepted + s.linesAccepted,
        linesRejected: acc.linesRejected + s.linesRejected,
        orders: acc.orders + s.orderIds.size,
        units: acc.units + s.units,
        revenuePiastres: acc.revenuePiastres + s.revenuePiastres,
      }),
      {
        linesRead: 0,
        linesAccepted: 0,
        linesRejected: 0,
        orders: 0,
        units: 0,
        revenuePiastres: 0,
      },
    );

    const totals = {
      linesRead: rawTotals.linesRead,
      linesAccepted: rawTotals.linesAccepted,
      linesRejected: rawTotals.linesRejected,
      orders: rawTotals.orders,
      units: rawTotals.units,
      revenueEgp: piastresToEgp(rawTotals.revenuePiastres),
    };
    const products = [...this.products.values()]
      .map((p): ProductSummary => {
        const unitsByStoreRecord: Record<string, number> = {};
        for (const store of stores) {
          unitsByStoreRecord[store.storeId] =
            p.unitsByStore.get(store.storeId) ?? 0;
        }
        return {
          category: p.category,
          name: p.name,
          revenueEgp: piastresToEgp(p.revenuePiastres),
          productCode: p.productCode,
          units: p.units,
          unitsByStore: unitsByStoreRecord,
        };
      })
      .sort((a, b) => {
        const diff = b.revenueEgp - a.revenueEgp;
        return diff !== 0 ? diff : a.productCode.localeCompare(b.productCode);
      });

    return {
      generatedAt: new Date().toISOString(),
      inputFiles: inputFiles,
      products: products,
      rejectsByReason: rejectsByReason,
      stores: StoresSummary,
      totals: totals,
    };
  }
}
