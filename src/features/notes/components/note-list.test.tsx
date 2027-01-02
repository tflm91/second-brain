import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { NoteListItem } from "../service";
import { NoteList } from "./note-list";

const note: NoteListItem = {
  id: "6d3c1f0e-0000-4000-8000-000000000001",
  title: "Einkauf",
  excerpt: "Milch <b>und</b> Brot",
  is_pinned: false,
  archived_at: null,
  deleted_at: null,
  updated_at: "2026-01-05T11:30:00+00:00",
};

describe("NoteList", () => {
  it("links to each note and shows its excerpt as plain text", () => {
    render(<NoteList notes={[note]} hasMore={false} page={1} />);
    const link = screen.getByRole("link", { name: /Einkauf/ });
    expect(link).toHaveAttribute("href", `/notes/${note.id}`);
    expect(link).toHaveTextContent("Milch <b>und</b> Brot");
    expect(link).toHaveTextContent("05.01.2026, 12:30");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: "Seiten" }),
    ).not.toBeInTheDocument();
  });

  it("names untitled notes and marks pinned ones", () => {
    const untitled = { ...note, title: " ", is_pinned: true };
    render(<NoteList notes={[untitled]} hasMore={false} page={1} />);
    expect(screen.getByRole("link", { name: /Ohne Titel/ })).toBeVisible();
    expect(screen.getByRole("img", { name: "Angepinnt" })).toBeVisible();
  });

  it("explains how to start when there are no notes", () => {
    render(<NoteList notes={[]} hasMore={false} page={1} />);
    expect(screen.getByText(/noch keine Notizen/)).toBeVisible();
  });

  it("offers the neighbouring pages", () => {
    render(<NoteList notes={[note]} hasMore page={2} />);
    expect(screen.getByRole("link", { name: "Zurück" })).toHaveAttribute(
      "href",
      "/notes?page=1",
    );
    expect(screen.getByRole("link", { name: "Weiter" })).toHaveAttribute(
      "href",
      "/notes?page=3",
    );
  });
});
