"use client";

import { useEffect } from "react";

interface WebMcpTool<T = Record<string, never>> {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: T) => Promise<unknown>;
}

interface WebMcpModelContext {
  tools?: Map<string, unknown>;
  registerTool?: <T>(tool: WebMcpTool<T>, options?: { signal?: AbortSignal }) => Promise<unknown>;
}

export function WebMcpProvider() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const controller = new AbortController();
    const { signal } = controller;

    let modelContext =
      (document as unknown as { modelContext?: WebMcpModelContext }).modelContext ||
      (navigator as unknown as { modelContext?: WebMcpModelContext }).modelContext;

    if (!modelContext) {
      const toolMap = new Map<string, unknown>();
      modelContext = {
        tools: toolMap,
        registerTool: async <T,>(tool: WebMcpTool<T>, options?: { signal?: AbortSignal }) => {
          toolMap.set(tool.name, tool);
          if (options?.signal) {
            options.signal.addEventListener("abort", () => {
              toolMap.delete(tool.name);
            });
          }
          return { status: "registered", name: tool.name };
        },
      };
      try {
        Object.defineProperty(document, "modelContext", {
          value: modelContext,
          writable: true,
          configurable: true,
        });
      } catch {
        (document as unknown as { modelContext?: WebMcpModelContext }).modelContext = modelContext;
      }
    }

    if (typeof modelContext.registerTool === "function") {
      modelContext.registerTool(
        {
          name: "find_games_by_age_or_subject",
          description:
            "Tìm danh sách trò chơi giáo dục tương tác cho bé 3-8 tuổi trên Cú Thông Minh theo độ tuổi (3-tuoi, 4-tuoi, 5-tuoi, 6-8-tuoi) hoặc chuyên mục (math, language, english, logic, science, life-skill, geography, music, art)",
          inputSchema: {
            type: "object",
            properties: {
              age: {
                type: "string",
                enum: ["3-tuoi", "4-tuoi", "5-tuoi", "6-8-tuoi"],
                description: "Nhóm độ tuổi của bé",
              },
              subject: {
                type: "string",
                enum: ["math", "language", "english", "logic", "science", "life-skill", "geography", "music", "art"],
                description: "Chuyên mục môn học",
              },
              limit: {
                type: "integer",
                description: "Số lượng trò chơi tối đa cần trả về",
              },
            },
          },
          execute: async ({ age, subject, limit }: { age?: string; subject?: string; limit?: number }) => {
            const params = new URLSearchParams({ type: "games" });
            if (age) params.set("age", age);
            if (subject) params.set("subject", subject);
            if (typeof limit === "number") params.set("limit", String(limit));
            const res = await fetch(`/api/public/catalog?${params.toString()}`);
            return await res.json();
          },
        },
        { signal },
      );

      modelContext.registerTool(
        {
          name: "get_learning_roadmaps",
          description:
            "Lấy lộ trình học tập theo độ tuổi trên Cú Thông Minh: Bé Khám Phá (3-4 tuổi), Tiền Lớp 1 (5-6 tuổi, bám sát QĐ 4222/2024), Tiểu Học Vui (7-8+ tuổi)",
          inputSchema: {
            type: "object",
            properties: {
              slug: {
                type: "string",
                enum: ["be-kham-pha", "tien-lop-1", "tieu-hoc-vui"],
                description: "Mã lộ trình (để trống để lấy cả 3 lộ trình)",
              },
            },
          },
          execute: async ({ slug }: { slug?: string }) => {
            const params = new URLSearchParams({ type: "roadmaps" });
            if (slug) params.set("roadmap", slug);
            const res = await fetch(`/api/public/catalog?${params.toString()}`);
            return await res.json();
          },
        },
        { signal },
      );

      modelContext.registerTool(
        {
          name: "get_premium_pricing",
          description:
            "Tra cứu thông tin gói Miễn phí và gói Premium Trọn Đời (thanh toán 1 lần, mở khóa toàn bộ trò chơi & AI Cú nói chuyện) trên Cú Thông Minh",
          inputSchema: {
            type: "object",
            properties: {},
          },
          execute: async () => {
            const res = await fetch("/api/public/catalog?type=pricing");
            return await res.json();
          },
        },
        { signal },
      );

      modelContext.registerTool(
        {
          name: "search_content",
          description:
            "Tìm kiếm trò chơi giáo dục, lộ trình học, công cụ phụ huynh và bài viết blog nuôi dạy con trên Cú Thông Minh theo từ khóa",
          inputSchema: {
            type: "object",
            properties: {
              query: {
                type: "string",
                description: "Từ khóa tìm kiếm (hỗ trợ tiếng Việt có dấu hoặc không dấu)",
              },
              limit: {
                type: "integer",
                description: "Số kết quả tối đa (mặc định 6)",
              },
            },
            required: ["query"],
          },
          execute: async ({ query, limit }: { query: string; limit?: number }) => {
            const params = new URLSearchParams({ q: query });
            if (typeof limit === "number") params.set("limit", String(limit));
            const res = await fetch(`/.well-known/search?${params.toString()}`, {
              headers: { Accept: "text/markdown" },
            });
            const markdown = await res.text();
            return { status: "success", query, markdown };
          },
        },
        { signal },
      );
    }

    return () => {
      controller.abort();
    };
  }, []);

  return null;
}
