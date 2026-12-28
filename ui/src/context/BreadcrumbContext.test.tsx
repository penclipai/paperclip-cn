// @vitest-environment jsdom

import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import i18n, { translateInstant } from "../i18n";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BreadcrumbProvider, buildDocumentTitle, useBreadcrumbs } from "./BreadcrumbContext";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

describe("BreadcrumbContext", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it("does not rerender consumers when breadcrumbs are set to the same values", () => {
    const renderCounts: number[] = [];
    let updateBreadcrumbs: ((crumbs: Array<{ label: string; href?: string }>) => void) | null = null;

    function TestConsumer() {
      const { breadcrumbs, setBreadcrumbs } = useBreadcrumbs();
      renderCounts.push(breadcrumbs.length);
      updateBreadcrumbs = setBreadcrumbs;
      return null;
    }

    act(() => {
      root.render(
        <BreadcrumbProvider>
          <TestConsumer />
        </BreadcrumbProvider>,
      );
    });

    expect(renderCounts).toHaveLength(1);

    act(() => {
      updateBreadcrumbs?.([{ label: "Issues", href: "/issues" }, { label: "PAP-1488" }]);
    });

    expect(renderCounts).toHaveLength(2);

    act(() => {
      updateBreadcrumbs?.([{ label: "Issues", href: "/issues" }, { label: "PAP-1488" }]);
    });

    expect(renderCounts).toHaveLength(2);
  });

  it("rerenders consumers when only the crumb identifier changes", () => {
    const renderCounts: number[] = [];
    let updateBreadcrumbs:
      | ((crumbs: Array<{ label: string; href?: string; identifier?: string }>) => void)
      | null = null;

    function TestConsumer() {
      const { breadcrumbs, setBreadcrumbs } = useBreadcrumbs();
      renderCounts.push(breadcrumbs.length);
      updateBreadcrumbs = setBreadcrumbs;
      return null;
    }

    act(() => {
      root.render(
        <BreadcrumbProvider>
          <TestConsumer />
        </BreadcrumbProvider>,
      );
    });

    expect(renderCounts).toHaveLength(1);

    act(() => {
      updateBreadcrumbs?.([{ label: "First task prompt", identifier: "PAP-1204" }]);
    });

    expect(renderCounts).toHaveLength(2);

    // Same everything but a new identifier must produce a fresh render.
    act(() => {
      updateBreadcrumbs?.([{ label: "First task prompt", identifier: "PAP-1205" }]);
    });

    expect(renderCounts).toHaveLength(3);

    // Identical identifier is a no-op.
    act(() => {
      updateBreadcrumbs?.([{ label: "First task prompt", identifier: "PAP-1205" }]);
    });

    expect(renderCounts).toHaveLength(3);
  });

  it("builds page titles with the selected company name before Paperclip", () => {
    expect(buildDocumentTitle([{ label: "Inbox" }], "Anachronist Wiki")).toBe(
      "Inbox • Anachronist Wiki • Paperclip CN",
    );
    expect(
      buildDocumentTitle(
        [{ label: "Issues", href: "/issues" }, { label: "PAP-3515" }],
        "Anachronist Wiki",
      ),
    ).toBe("PAP-3515 • Issues • Anachronist Wiki • Paperclip CN");
  });

  it("includes a task identifier before its name without changing breadcrumb order", () => {
    expect(
      buildDocumentTitle(
        [{ label: "Issues" }, { label: "First task prompt", identifier: "PAP-1204" }],
        "Anachronist Wiki",
      ),
    ).toBe("PAP-1204 — First task prompt • Issues • Anachronist Wiki • Paperclip CN");
    expect(buildDocumentTitle([{ label: "First task prompt", identifier: "  PAP-1204  " }])).toBe(
      "PAP-1204 — First task prompt • Paperclip CN",
    );
  });

  it("keeps titles unchanged when identifiers are missing or blank", () => {
    expect(buildDocumentTitle([{ label: "First task prompt" }], "Anachronist Wiki")).toBe(
      "First task prompt • Anachronist Wiki • Paperclip CN",
    );
    expect(buildDocumentTitle([{ label: "First task prompt", identifier: "   " }])).toBe(
      "First task prompt • Paperclip CN",
    );
  });

  it("does not repeat an identifier that is already the label", () => {
    expect(buildDocumentTitle([{ label: "PAP-1204", identifier: "PAP-1204" }])).toBe(
      "PAP-1204 • Paperclip CN",
    );
    expect(buildDocumentTitle([{ label: "PAP-1204", identifier: "  PAP-1204  " }])).toBe(
      "PAP-1204 • Paperclip CN",
    );
  });

  it("omits blank company names from page titles", () => {
    expect(buildDocumentTitle([{ label: "Inbox" }], "  ")).toBe("Inbox • Paperclip CN");
    expect(buildDocumentTitle([], null)).toBe("Paperclip CN");
  });

  it("recomputes translated breadcrumb titles on a locale change without changing user labels", async () => {
    function DashboardBreadcrumb() {
      const { setBreadcrumbs } = useBreadcrumbs();

      useEffect(() => {
        setBreadcrumbs([
          { label: translateInstant("Dashboard") },
          { label: "Northstar Labs" },
        ]);
      }, [setBreadcrumbs]);

      return null;
    }

    await act(async () => {
      await i18n.changeLanguage("zh-CN");
      root.render(
        <BreadcrumbProvider companyName="Northstar Labs">
          <DashboardBreadcrumb />
        </BreadcrumbProvider>,
      );
    });

    expect(document.title).toBe("Northstar Labs • 仪表盘 • Northstar Labs • Paperclip CN");

    await act(async () => {
      await i18n.changeLanguage("en");
    });

    expect(document.title).toBe("Northstar Labs • Dashboard • Northstar Labs • Paperclip CN");
  });

  it("updates the document title when tasks and identifiers change", () => {
    let updateBreadcrumbs: ReturnType<typeof useBreadcrumbs>["setBreadcrumbs"] | null = null;

    function TestConsumer() {
      updateBreadcrumbs = useBreadcrumbs().setBreadcrumbs;
      return null;
    }

    act(() => {
      root.render(
        <BreadcrumbProvider companyName="Anachronist Wiki">
          <TestConsumer />
        </BreadcrumbProvider>,
      );
    });
    expect(document.title).toBe("Anachronist Wiki • Paperclip CN");

    act(() => {
      updateBreadcrumbs?.([{ label: "First task prompt", identifier: "PAP-1204" }]);
    });
    expect(document.title).toBe("PAP-1204 — First task prompt • Anachronist Wiki • Paperclip CN");

    act(() => {
      updateBreadcrumbs?.([{ label: "First task prompt", identifier: "PAP-1205" }]);
    });
    expect(document.title).toBe("PAP-1205 — First task prompt • Anachronist Wiki • Paperclip CN");

    act(() => {
      updateBreadcrumbs?.([{ label: "Second task prompt", identifier: "PAP-1206" }]);
    });
    expect(document.title).toBe("PAP-1206 — Second task prompt • Anachronist Wiki • Paperclip CN");

    act(() => {
      root.render(
        <BreadcrumbProvider companyName="Another Company">
          <TestConsumer />
        </BreadcrumbProvider>,
      );
    });
    expect(document.title).toBe("PAP-1206 — Second task prompt • Another Company • Paperclip CN");

    act(() => {
      updateBreadcrumbs?.([]);
    });
    expect(document.title).toBe("Another Company • Paperclip CN");
  });

  it("uses documentTitle overrides in buildDocumentTitle without changing label fallback", () => {
    expect(
      buildDocumentTitle([{ label: "Chat", documentTitle: "Codie • Chat" }], "Paperclip"),
    ).toBe("Codie • Chat • Paperclip • Paperclip CN");
    expect(
      buildDocumentTitle([{ label: "Chat", documentTitle: "   " }], "Paperclip"),
    ).toBe("Chat • Paperclip • Paperclip CN");
  });

  it("updates document.title when only documentTitle changes", () => {
    const renderCounts: number[] = [];
    let updateBreadcrumbs: ReturnType<typeof useBreadcrumbs>["setBreadcrumbs"] | null = null;

    function TestConsumer() {
      const { breadcrumbs, setBreadcrumbs } = useBreadcrumbs();
      renderCounts.push(breadcrumbs.length);
      updateBreadcrumbs = setBreadcrumbs;
      return null;
    }

    act(() => {
      root.render(
        <BreadcrumbProvider companyName="Paperclip">
          <TestConsumer />
        </BreadcrumbProvider>,
      );
    });

    act(() => {
      updateBreadcrumbs?.([{ label: "Chat", documentTitle: "Codie • Chat" }]);
    });
    expect(document.title).toBe("Codie • Chat • Paperclip • Paperclip CN");
    const countAfterCodie = renderCounts.length;

    act(() => {
      updateBreadcrumbs?.([{ label: "Chat", documentTitle: "Codie • Chat" }]);
    });
    expect(renderCounts.length).toBe(countAfterCodie);

    act(() => {
      updateBreadcrumbs?.([{ label: "Chat", documentTitle: "Mayer • Chat" }]);
    });
    expect(document.title).toBe("Mayer • Chat • Paperclip • Paperclip CN");
    expect(renderCounts.length).toBe(countAfterCodie + 1);
  });
});
