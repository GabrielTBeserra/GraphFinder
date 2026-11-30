#!/usr/bin/env python3
"""Gera server-improvement-proposals.pdf — propostas de melhoria do modo server.

Uso:  python scripts/server-proposals-pdf.py [saida.pdf]
Fontes: TTFs do Windows para suporte a acentos PT-BR.
"""

import os
import sys

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.platypus import (
    BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, PageBreak,
    NextPageTemplate, Table, TableStyle, KeepTogether, HRFlowable,
)

# ---------------------------------------------------------------- fonts
FONTS_DIR = "C:/Windows/Fonts"
pdfmetrics.registerFont(TTFont("Sans", f"{FONTS_DIR}/arial.ttf"))
pdfmetrics.registerFont(TTFont("Sans-Bold", f"{FONTS_DIR}/arialbd.ttf"))
pdfmetrics.registerFont(TTFont("Sans-Italic", f"{FONTS_DIR}/ariali.ttf"))
pdfmetrics.registerFont(TTFont("Mono", f"{FONTS_DIR}/consola.ttf"))
pdfmetrics.registerFont(TTFont("Mono-Bold", f"{FONTS_DIR}/consolab.ttf"))
registerFontFamily("Sans", normal="Sans", bold="Sans-Bold", italic="Sans-Italic", boldItalic="Sans-Bold")
registerFontFamily("Mono", normal="Mono", bold="Mono-Bold", italic="Mono", boldItalic="Mono-Bold")

# ---------------------------------------------------------------- palette do documento (layout, não do produto)
DOC_BG = colors.HexColor("#0B0E10")
DOC_PANEL = colors.HexColor("#141B1E")
DOC_ACCENT = colors.HexColor("#8FFFBD")
DOC_INK = colors.HexColor("#E9F0EE")
DOC_MUTED = colors.HexColor("#8A9895")

PAGE_INK = colors.HexColor("#1C2224")
PAGE_MUTED = colors.HexColor("#5D6B68")
PAGE_LINE = colors.HexColor("#D6DDDA")
PAGE_ACCENT = colors.HexColor("#0E7A4B")   # verde escuro legível em fundo claro
PAGE_ACCENT_SOFT = colors.HexColor("#E6F7EE")
PAGE_HEAD = colors.HexColor("#0B0E10")

PAGE_W, PAGE_H = A4
M = 16 * mm

# ---------------------------------------------------------------- estilos
def st(name, **kw):
    base = dict(fontName="Sans", fontSize=9.5, leading=13.5, textColor=PAGE_INK,
                alignment=TA_LEFT, spaceAfter=4)
    base.update(kw)
    return ParagraphStyle(name, **base)

S = {
    "h1":      st("h1", fontName="Sans-Bold", fontSize=20, leading=24, textColor=PAGE_HEAD,
                  spaceBefore=6, spaceAfter=2),
    "h1sub":   st("h1sub", fontName="Mono", fontSize=8.5, leading=12, textColor=PAGE_ACCENT,
                  spaceAfter=8),
    "h2":      st("h2", fontName="Sans-Bold", fontSize=13, leading=16, textColor=PAGE_HEAD,
                  spaceBefore=10, spaceAfter=4),
    "h3":      st("h3", fontName="Sans-Bold", fontSize=10.5, leading=14, textColor=PAGE_HEAD,
                  spaceBefore=8, spaceAfter=3),
    "body":    st("body"),
    "body_m":  st("body_m", textColor=PAGE_MUTED),
    "small":   st("small", fontSize=8, leading=11, textColor=PAGE_MUTED),
    "mono":    st("mono", fontName="Mono", fontSize=8, leading=11, textColor=PAGE_INK),
    "mono_m":  st("mono_m", fontName="Mono", fontSize=8, leading=11, textColor=PAGE_MUTED),
    "feat_t":  st("feat_t", fontName="Sans-Bold", fontSize=10, leading=13, textColor=PAGE_HEAD,
                  spaceAfter=2),
    "feat_b":  st("feat_b", fontSize=8.8, leading=12.2, spaceAfter=2),
    "feat_m":  st("feat_m", fontName="Mono", fontSize=7.2, leading=10, textColor=PAGE_MUTED),
    "badge":   st("badge", fontName="Mono-Bold", fontSize=9, leading=12,
                  textColor=colors.white, alignment=1),
    "swatch":  st("swatch", fontName="Mono", fontSize=6.4, leading=8.4, textColor=PAGE_MUTED,
                  alignment=1),
    "cell":    st("cell", fontSize=8.4, leading=11),
    "cell_m":  st("cell_m", fontName="Mono", fontSize=7.8, leading=10.5),
    "cell_h":  st("cell_h", fontName="Mono-Bold", fontSize=7.6, leading=10,
                  textColor=PAGE_MUTED),
    "cover":   st("cover", fontSize=11, leading=15, textColor=DOC_INK),
}

# ---------------------------------------------------------------- conteúdo
PRIORITIES = {
    "P0": ("P0", colors.HexColor("#0E7A4B"), "alto impacto · baixo esforço — fundação"),
    "P1": ("P1", colors.HexColor("#B45309"), "médio esforço · alto retorno — operação"),
    "P2": ("P2", colors.HexColor("#5B5EA6"), "estrutural — profundidade"),
}

FEATURES = [
    ("P0", "Roteamento real e deep links",
     "Hoje a view ativa vive apenas em estado React (`active`), sem URL. Adotar hash router leve "
     "(<font name='Mono'>#/projects</font>, <font name='Mono'>#/index-jobs/&lt;id&gt;</font>) ou "
     "react-router: back/forward do browser funciona, links compartilháveis entre operadores e "
     "deep-link direto a partir de alertas e do Update toast.",
     "view state em App.tsx ~L1214 · sem dependência nova se hash router"),
    ("P0", "Design tokens + light mode",
     "Extrair os valores de `styles.css` para camada de tema (`data-theme` + tokens semânticos "
     "--success/--info/--radius/--elev). Habilita as 5 paletas propostas neste documento e um "
     "toggle dark/light persistido em localStorage — hoje o tema é único e hardcoded.",
     "styles.css :root ~L1 · pré-requisito das paletas"),
    ("P0", "Nav com ícones e agrupamento",
     "Sidebar hoje é uma lista plana de 10 botões de texto. Agrupar em seções com ícones SVG "
     "(Lucide): <b>Observe</b> (Overview, Graph, Index jobs, Audit), <b>Manage</b> (Projects, "
     "Sources, Providers), <b>Access</b> (API tokens, Team, Sessions), <b>Tools</b> (Search lab, "
     "Updates). Sidebar colapsável para dar espaço ao conteúdo.",
     "navItems em App.tsx ~L1208"),
    ("P0", "Data grid real",
     "Jobs, Audit e Sources renderizam 'rows' em div, sem ordenação, filtro ou paginação. "
     "Introduzir uma tabela canônica (sort por coluna, sticky header, paginação client-side, "
     "density toggle) reutilizada nas três seções.",
     "JobsManager ~L777 · AuditViewer ~L1182"),
    ("P0", "Separar Team/Users de API tokens",
     "`TokensUsersManager` mistura tokens de API e gestão de usuários numa única view. Separar "
     "em 'Team' (usuários, roles, sessões ativas com revogação) e 'API tokens' (escopos, "
     "expiração, uso por token).",
     "TokensUsersManager ~L974 · API /api/v1/users já existe"),

    ("P1", "Live updates via SSE/WebSocket",
     "Jobs fazem polling a cada 1s com setInterval. Adicionar endpoint "
     "<font name='Mono'>/api/v1/events</font> (SSE) para progresso de jobs, conclusão e falhas — "
     "progress bars com % real e ETA, e menos carga no Postgres.",
     "polling em App.tsx ~L816"),
    ("P1", "Command palette (Ctrl+K)",
     "Paleta global para saltar entre views, buscar projeto por nome, disparar reindex e trocar "
     "tema — padrão esperado em consoles de operação (Linear, Vercel, GitHub).",
     "componente novo · sem mudança de API"),
    ("P1", "Notification center",
     "Hoje só existe o toast de update. Drawer de notificações com histórico (job concluído, "
     "job falhou, webhook rejeitado, nova release), badge persistente na topbar e link direto "
     "para o recurso afetado.",
     "estende padrão do update-toast ~L1322"),
    ("P1", "Dashboard de observabilidade",
     "Overview exibe apenas 3 cards estáticos. Consumir <font name='Mono'>/metrics</font> + "
     "endpoints agregados para charts: jobs por status (24h), latência de search p50/p95, "
     "tamanho do índice por geração, taxa de erro de webhooks.",
     "métricas em api.rs ~L59 · biblioteca de charts leve ou SVG próprio"),
    ("P1", "Editor de managed vault",
     "A API já aceita upsert de documentos de vault (<font name='Mono'>vault-documents</font>), "
     "mas o admin não tem UI. Editor markdown com preview, visualização dos chunks gerados por "
     "header (##/###) e hints de wikilinks — alinhado ao AGENTS.md do vault.",
     "rota em api.rs ~L123 · storage/vault.rs"),
    ("P1", "Graph viewer 2.0",
     "Canvas próprio hoje só faz pan/zoom e seleção. Adicionar busca de nó, filtro por "
     "comunidade, ego-network N-hop (paridade com o desktop) e export de PNG + graph.html "
     "standalone para compartilhamento.",
     "GraphCanvas.tsx · parity com export_artifacts do desktop"),
    ("P1", "Diff entre generations",
     "Rollback já existe; falta comparar. Endpoint <font name='Mono'>/generations/diff</font> + "
     "view mostrando nós/documentos adicionados e removidos e delta de tamanho do índice entre "
     "a geração ativa e a anterior.",
     "generations.rs · requer endpoint novo"),
    ("P1", "Webhook test + delivery log",
     "Configuração de webhook é cega: sem teste nem histórico. Botão 'send test event' e log "
     "das últimas N entregas (status HTTP, latência, motivo de rejeição) por source.",
     "webhooks.rs · ui em SourcesManager ~L490"),

    ("P2", "Aba MCP (tool-call observability)",
     "O endpoint <font name='Mono'>/mcp</font> aceita tools/call mas não há visibilidade: "
     "instrumentar contadores por ferramenta, clientes conectados, latência p50/p95 e erros — "
     "surfaced numa aba dedicada do admin.",
     "mcp handler em api.rs ~L2291"),
    ("P2", "i18n PT/EN",
     "Strings hoje misturam português e inglês (ex.: erro de login em PT, labels em EN). "
     "Centralizar em dicionário de strings com toggle de idioma.",
     "LoginScreen ~L79 · espalhado pelo App.tsx"),
    ("P2", "Health/readiness surfacing",
     "Endpoints <font name='Mono'>/health</font> e <font name='Mono'>/ready</font> existem mas "
     "não aparecem no admin. Card de status (DB pool, embedder warm, versão) no header ou "
     "seção System.",
     "api.rs ~L57-58"),
    ("P2", "Export de audit (CSV/JSONL)",
     "AuditViewer lista eventos mas não exporta. Botão export respeitando filtros aplicados, "
     "para compliance e debugging offline.",
     "AuditViewer ~L1182 · storage/audit.rs"),
    ("P2", "Bulk operations",
     "Reindex em massa por seleção de projects/sources e cancelamento múltiplo de jobs — "
     "economia de cliques em cenários de recovery.",
     "SourcesManager/JobsManager · endpoints existentes bastam"),
]

UI_CHANGES = [
    ("Componentização",
     "App.tsx tem 1343 linhas com 8 views inline. Extrair para <font name='Mono'>views/*.tsx</font> "
     "+ kit <font name='Mono'>ui/</font> compartilhado (Button, Card, Badge, Table, Modal, Toast)."),
    ("Tokens de design",
     "Hoje: cantos 100% quadrados, sombras só no login, spacing ad-hoc. Definir escala "
     "<font name='Mono'>--radius-xs..lg</font> (manter DNA brutalista com radius 2-4px, não 12px), "
     "grid de 8pt e 3 níveis de elevação."),
    ("Sistema de status",
     "Badges consistentes para job status (queued/running/done/failed/cancelled) e source health "
     "— sempre cor + texto/ícone, nunca só cor. Progress bars com % numérico e ETA."),
    ("Loading e empty states",
     "Skeleton loaders no lugar de spinners/texto solto; empty states desenhados com ilustração, "
     "descrição e CTA primária (ex.: 'No projects yet' → botão Create project)."),
    ("Topbar",
     "Breadcrumb da seção + search global + notification bell + version chip + user menu — "
     "substituindo o header atual que só repete o nome da view."),
    ("Login",
     "Split-screen: painel de marca (logo, tagline, status do servidor) à esquerda, form à "
     "direita com SSO/OIDC proeminente e estados de erro inline por campo."),
    ("Mobile",
     "Em <800px a sidebar vira grid de botões empilhados. Propor topbar + bottom sheet nav, "
     "mantendo Graph e Search lab utilizáveis em telas pequenas."),
    ("Acessibilidade",
     "focus-visible em todos os interativos (hoje só inputs), aria-label em botões icon-only, "
     "prefers-reduced-motion para toast/orbit/pulse, contraste ≥ 4.5:1 no muted text."),
]

PALETTES = [
    {
        "id": "A", "name": "Verdant Console", "kind": "dark — evolução da atual",
        "desc": "Refina a identidade mint existente: neutros levemente aquecidos, warning/danger "
                "reajustados para contraste AA, e dois novos tokens semânticos (--info, --success). "
                "Mudança mínima, maior legibilidade.",
        "tokens": [
            ("--bg", "#080B0D"), ("--panel", "#10161A"), ("--panel-2", "#151D22"),
            ("--ink", "#E8F0EE"), ("--muted", "#8A9895"), ("--line", "#26333A"),
            ("--accent", "#8FFFBD"), ("--accent-ink", "#06120B"),
            ("--info", "#7DD3FC"), ("--success", "#4ADE80"),
            ("--warning", "#FFB86B"), ("--danger", "#FF6B7A"),
        ],
    },
    {
        "id": "B", "name": "Slate Ops", "kind": "dark — enterprise",
        "desc": "Família slate/indigo com accent verde operacional (sugerida pelo motor de "
                "design ui-ux-pro-max, perfil 'Financial Dashboard'). Aparência de console "
                "enterprise, excelente para longas sessões de monitoramento.",
        "tokens": [
            ("--bg", "#020617"), ("--panel", "#0E1223"), ("--panel-2", "#1A1E2F"),
            ("--ink", "#F8FAFC"), ("--muted", "#94A3B8"), ("--line", "#334155"),
            ("--accent", "#22C55E"), ("--accent-ink", "#03130A"),
            ("--info", "#38BDF8"), ("--success", "#22C55E"),
            ("--warning", "#FBBF24"), ("--danger", "#EF4444"),
        ],
    },
    {
        "id": "C", "name": "Iris Night", "kind": "dark — Obsidian-adjacent",
        "desc": "Acento ameixa/íris sobre neutros frios — família já explorada nos estudos de "
                "layout do desktop e familiar a usuários de Obsidian/PKM. Sofisticação sem "
                "perder o ar de ferramenta.",
        "tokens": [
            ("--bg", "#0B0B10"), ("--panel", "#12121A"), ("--panel-2", "#1A1A26"),
            ("--ink", "#ECEAF4"), ("--muted", "#8B87A0"), ("--line", "#2A2A3D"),
            ("--accent", "#A78BFA"), ("--accent-ink", "#170C33"),
            ("--info", "#7DD3FC"), ("--success", "#34D399"),
            ("--warning", "#FBBF24"), ("--danger", "#FB7185"),
        ],
    },
    {
        "id": "D", "name": "Brassworks", "kind": "dark — engine room",
        "desc": "Latão + aço: accent âmbar quente sobre cinzas minerais. Tradução literal de "
                "'sala de máquinas' — combina com o tom 'control room' do login atual e se "
                "diferencia dos dashboards verdes do mercado.",
        "tokens": [
            ("--bg", "#0C0B09"), ("--panel", "#15130F"), ("--panel-2", "#1D1A14"),
            ("--ink", "#F2EDE4"), ("--muted", "#9A917F"), ("--line", "#332E24"),
            ("--accent", "#F5B14C"), ("--accent-ink", "#241503"),
            ("--info", "#93C5FD"), ("--success", "#A3E635"),
            ("--warning", "#F5B14C"), ("--danger", "#F87171"),
        ],
    },
    {
        "id": "E", "name": "Paper & Oxide", "kind": "light — editorial",
        "desc": "Variante clara para operação diurna / telas compartilhadas: papel quente, "
                "tinta grafite, acento terracota oxidado. Pare de accent com a família "
                "Brassworks para transição dark/light coerente.",
        "tokens": [
            ("--bg", "#F7F5F0"), ("--panel", "#FFFFFF"), ("--panel-2", "#EFEDE6"),
            ("--ink", "#1C1B18"), ("--muted", "#6B675D"), ("--line", "#D8D4C9"),
            ("--accent", "#C2410C"), ("--accent-ink", "#FFF7ED"),
            ("--info", "#2563EB"), ("--success", "#15803D"),
            ("--warning", "#D97706"), ("--danger", "#DC2626"),
        ],
    },
]

A11Y = [
    "Contraste de texto ≥ 4.5:1 (checar --muted em --panel nas 5 paletas)",
    "Focus ring visível em botões, links e rows selecionáveis (hoje só inputs têm)",
    "aria-label em botões icon-only e no dismiss do toast",
    "Status nunca por cor isolada — sempre par cor+texto",
    "prefers-reduced-motion: desligar update-pulse, toast-in e success-orbit",
    "Tabela com &lt;th scope&gt; e navegação por teclado na command palette",
    "Alvo de toque ≥ 44px no modo mobile",
]

ROADMAP = [
    ("Fase 1 — Fundação", "Design tokens + light/dark, roteamento, nav agrupada, data grid, "
     "separação Team/Tokens. Saída: UI consistente e links compartilháveis."),
    ("Fase 2 — Operação", "SSE live updates, notification center, command palette, dashboard "
     "de observabilidade, webhook test log. Saída: console de operação em tempo real."),
    ("Fase 3 — Profundidade", "Vault editor, Graph 2.0 + export, diff de generations, aba MCP, "
     "i18n, audit export, bulk ops. Saída: paridade de gestão com a API inteira."),
]

# ---------------------------------------------------------------- helpers
def hex_to_rgb(h):
    return colors.HexColor(h)

def swatch_bar(tokens):
    """Barra de swatches: linha colorida + linha de hex."""
    n = len(tokens)
    width = PAGE_W - 2 * M
    cw = width / n
    data = [["" for _ in tokens], [Paragraph(t[1], S["swatch"]) for t in tokens]]
    t = Table(data, colWidths=[cw] * n, rowHeights=[26, None])
    style = [
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 1),
        ("RIGHTPADDING", (0, 0), (-1, -1), 1),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ("LINEBELOW", (0, 0), (-1, 0), 0.5, PAGE_LINE),
    ]
    for i, (_, hexv) in enumerate(tokens):
        style.append(("BACKGROUND", (i, 0), (i, 0), hex_to_rgb(hexv)))
    t.setStyle(TableStyle(style))
    return t

def token_table(tokens):
    rows = [[Paragraph("TOKEN", S["cell_h"]), Paragraph("", S["cell_h"]),
             Paragraph("HEX", S["cell_h"]), Paragraph("PAPEL", S["cell_h"])]]
    roles = {"--bg": "fundo", "--panel": "painel", "--panel-2": "painel alt.",
             "--ink": "texto", "--muted": "texto 2º", "--line": "borda",
             "--accent": "acento/CTA", "--accent-ink": "texto s/ acento",
             "--info": "info", "--success": "ok", "--warning": "alerta",
             "--danger": "erro"}
    for name, hexv in tokens:
        rows.append([Paragraph(name, S["cell_m"]), "",
                     Paragraph(hexv, S["cell_m"]),
                     Paragraph(roles.get(name, ""), S["cell"])])
    col = (PAGE_W - 2 * M)
    t = Table(rows, colWidths=[col * .34, col * .10, col * .22, col * .34])
    t.setStyle(TableStyle([
        ("LINEBELOW", (0, 0), (-1, 0), 0.7, PAGE_LINE),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, colors.HexColor("#EAEEF0")),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        *[("BACKGROUND", (1, i), (1, i), hex_to_rgb(tokens[i - 1][1])) for i in range(1, len(rows))],
    ]))
    return t

def feature_card(prio, title, body, meta):
    _, pc, _ = PRIORITIES[prio]
    badge = Table([[Paragraph(prio, S["badge"])]], colWidths=[11 * mm], rowHeights=[8 * mm])
    badge.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), pc),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    inner = Table([[badge, [Paragraph(title, S["feat_t"]),
                            Paragraph(body, S["feat_b"]),
                            Paragraph(meta, S["feat_m"])]]],
                  colWidths=[14 * mm, PAGE_W - 2 * M - 14 * mm])
    inner.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, PAGE_LINE),
    ]))
    return inner

# ---------------------------------------------------------------- page decorators
def draw_cover(c, doc):
    c.saveState()
    c.setFillColor(DOC_BG)
    c.rect(0, 0, PAGE_W, PAGE_H, stroke=0, fill=1)
    # linhas finas decorativas
    c.setStrokeColor(colors.Color(1, 1, 1, alpha=0.06))
    c.setLineWidth(0.5)
    for x in range(0, int(PAGE_W), 96):
        c.line(x, 0, x, PAGE_H)
    # marca
    c.setFillColor(DOC_ACCENT)
    c.rect(M, PAGE_H - M - 12 * mm, 12 * mm, 12 * mm, stroke=0, fill=1)
    c.setFillColor(colors.HexColor("#06120B"))
    c.setFont("Mono-Bold", 11)
    c.drawCentredString(M + 6 * mm, PAGE_H - M - 8.5 * mm, "GF")
    c.setFillColor(DOC_ACCENT)
    c.setFont("Mono-Bold", 9)
    c.drawString(M, PAGE_H - M - 20 * mm, "G R A P H F I N D E R   S E R V E R")
    c.setFillColor(DOC_INK)
    c.setFont("Sans-Bold", 40)
    c.drawString(M, PAGE_H - M - 34 * mm, "Propostas de melhoria")
    c.drawString(M, PAGE_H - M - 47 * mm, "do modo server.")
    c.setFillColor(DOC_MUTED)
    c.setFont("Sans", 11.5)
    c.drawString(M, PAGE_H - M - 58 * mm,
                 "Funcionalidades, mudanças de interface e paletas de cores para o")
    c.drawString(M, PAGE_H - M - 63 * mm,
                 "painel admin — server/ + server/apps/admin.")
    # fita com os accents das 5 paletas
    y = M + 66 * mm
    accents = [p["tokens"][6][1] for p in PALETTES]
    names = [p["name"] for p in PALETTES]
    bw = (PAGE_W - 2 * M) / len(accents)
    for i, (hx, nm) in enumerate(zip(accents, names)):
        c.setFillColor(hex_to_rgb(hx))
        c.rect(M + i * bw, y, bw - 2, 14 * mm, stroke=0, fill=1)
        c.setFillColor(DOC_MUTED)
        c.setFont("Mono", 7)
        c.drawString(M + i * bw, y - 4 * mm, nm)
    c.setFont("Mono", 8)
    c.setFillColor(DOC_MUTED)
    c.drawString(M, M + 8 * mm, "graphfinder server proposals · 2026-11-29 · generated by Devin")
    c.restoreState()

def draw_page(c, doc):
    c.saveState()
    c.setFont("Mono", 7)
    c.setFillColor(PAGE_MUTED)
    c.drawString(M, PAGE_H - 10 * mm, "GRAPHFINDER SERVER — IMPROVEMENT PROPOSALS")
    c.drawRightString(PAGE_W - M, PAGE_H - 10 * mm, f"p. {doc.page}")
    c.setStrokeColor(PAGE_LINE)
    c.setLineWidth(0.5)
    c.line(M, PAGE_H - 12 * mm, PAGE_W - M, PAGE_H - 12 * mm)
    c.restoreState()

# ---------------------------------------------------------------- build
def build(path):
    doc = BaseDocTemplate(path, pagesize=A4,
                          leftMargin=M, rightMargin=M, topMargin=20 * mm, bottomMargin=14 * mm,
                          title="GraphFinder Server — Propostas de melhoria",
                          author="Devin")
    cover_frame = Frame(M, M, PAGE_W - 2 * M, PAGE_H - 2 * M, id="cover")
    body_frame = Frame(M, 14 * mm, PAGE_W - 2 * M, PAGE_H - 34 * mm, id="body")
    doc.addPageTemplates([
        PageTemplate(id="cover", frames=[cover_frame], onPage=draw_cover),
        PageTemplate(id="body", frames=[body_frame], onPage=draw_page),
    ])

    story = [NextPageTemplate("body"), Spacer(1, 1), PageBreak()]

    # ---- 1. sumário executivo
    story += [
        Paragraph("1 · SUMÁRIO", S["h1sub"]),
        Paragraph("O console de operação do GraphFinder Server, elevado.", S["h1"]),
        HRFlowable(width="100%", thickness=1.2, color=PAGE_ACCENT, spaceAfter=10),
        Paragraph(
            "O modo server (<font name='Mono'>server/</font>) é a variante multi-usuário do "
            "GraphFinder: workspace Rust independente (gf-core, gf-storage, gf-indexer, gf-mcp, "
            "gf-server) sobre PostgreSQL + pgvector, com painel admin React em "
            "<font name='Mono'>server/apps/admin</font>. A base funcional já é sólida — OIDC, "
            "webhooks, generations com rollback, audit log e graph viewer — mas a interface é uma "
            "primeira camada: 10 views dentro de um único arquivo de 1343 linhas, sem roteamento, "
            "tema único e navegação por texto puro.", S["body"]),
        Spacer(1, 4),
        Paragraph(
            "Este documento propõe <b>18 funcionalidades</b> priorizadas (P0/P1/P2), "
            "<b>8 frentes de mudança de interface</b> e <b>5 paletas</b> completas "
            "(4 dark + 1 light) já mapeadas para os tokens CSS existentes.", S["body"]),
        Spacer(1, 8),
    ]

    # ---- 2. auditoria
    story += [
        Paragraph("2 · AUDITORIA DO ESTADO ATUAL", S["h1sub"]),
        Paragraph("O que já existe — e onde dói.", S["h1"]),
        HRFlowable(width="100%", thickness=1.2, color=PAGE_ACCENT, spaceAfter=10),
        Paragraph("<b>Pontos fortes</b>", S["h3"]),
        Paragraph(
            "· Cobertura de API ampla: auth login+OIDC, projects, sources git e managed vault, "
            "providers com credenciais criptografadas (AES-256-GCM), webhooks multi-fornecedor, "
            "index jobs com cancel e rollback de generations, tokens escopados, users/roles, "
            "audit events, update status e project graph.", S["body"]),
        Paragraph(
            "· Identidade visual consistente: dark + mint <font name='Mono'>#8FFFBD</font>, "
            "Geist Sans + JetBrains Mono, DNA brutalista coerente.", S["body"]),
        Paragraph(
            "· Fundamentos de UX presentes: polling de jobs, toast de update, progress bars, "
            "empty states e breakpoints responsivos.", S["body"]),
        Paragraph("<b>Dores concretas</b>", S["h3"]),
        Paragraph(
            "· Sem roteamento: refresh perde a view; impossível linkar um job ou projeto.", S["body"]),
        Paragraph(
            "· Overview é decorativo: 3 cards estáticos sem métricas reais apesar de /metrics "
            "existir.", S["body"]),
        Paragraph(
            "· Monólito: App.tsx com 1343 linhas e 8 views inline; nav plana de 10 itens sem "
            "agrupamento nem ícones.", S["body"]),
        Paragraph(
            "· API subexposta: vault-documents, rate limits, health/ready e MCP não têm UI.", S["body"]),
        Paragraph(
            "· Tema único hardcoded; strings misturando PT e EN; foco de teclado só em inputs.", S["body"]),
    ]

    # ---- 3. funcionalidades
    story += [
        PageBreak(),
        Paragraph("3 · PROPOSTAS DE FUNCIONALIDADES", S["h1sub"]),
        Paragraph("18 itens, priorizados por impacto x esforço.", S["h1"]),
        HRFlowable(width="100%", thickness=1.2, color=PAGE_ACCENT, spaceAfter=10),
    ]
    for prio in ("P0", "P1", "P2"):
        tag, pc, desc = PRIORITIES[prio]
        story.append(Paragraph(
            f"<font name='Mono-Bold' color='{pc.hexval()}'>{tag}</font>&nbsp;&nbsp;"
            f"<font color='#5D6B68'>{desc}</font>", S["h3"]))
        for fp, title, body, meta in FEATURES:
            if fp == prio:
                story.append(KeepTogether(feature_card(fp, title, body, meta)))

    # ---- 4. interface
    story += [
        PageBreak(),
        Paragraph("4 · MUDANÇAS DE INTERFACE", S["h1sub"]),
        Paragraph("8 frentes de redesign do admin.", S["h1"]),
        HRFlowable(width="100%", thickness=1.2, color=PAGE_ACCENT, spaceAfter=10),
    ]
    for title, body in UI_CHANGES:
        story.append(KeepTogether([
            Paragraph(f"· <b>{title}</b>", S["h3"]),
            Paragraph(body, S["body"]),
        ]))

    # ---- 5. paletas
    story += [
        PageBreak(),
        Paragraph("5 · PALETAS PROPOSTAS", S["h1sub"]),
        Paragraph("4 temas dark + 1 light, prontos para tokens.", S["h1"]),
        HRFlowable(width="100%", thickness=1.2, color=PAGE_ACCENT, spaceAfter=10),
        Paragraph(
            "Todas as paletas usam exatamente os tokens já existentes em "
            "<font name='Mono'>styles.css</font> (--bg, --panel, --panel-2, --ink, --muted, "
            "--line, --accent, --accent-ink, --warning, --danger) mais dois novos semânticos "
            "(--info, --success). A troca é 100% por CSS variables via "
            "<font name='Mono'>data-theme</font>.", S["body"]),
        Spacer(1, 6),
    ]
    for p in PALETTES:
        story.append(KeepTogether([
            Paragraph(f"<font name='Mono-Bold' color='#0E7A4B'>{p['id']}</font>&nbsp;&nbsp;"
                      f"<b>{p['name']}</b>&nbsp;&nbsp;<font color='#5D6B68'>{p['kind']}</font>",
                      S["h3"]),
            Paragraph(p["desc"], S["body"]),
            swatch_bar(p["tokens"]),
            Spacer(1, 4),
            token_table(p["tokens"]),
            Spacer(1, 10),
        ]))

    # ---- 6. a11y + roadmap
    story += [
        PageBreak(),
        Paragraph("6 · ACESSIBILIDADE & ROADMAP", S["h1sub"]),
        Paragraph("Checklist e sequência sugerida.", S["h1"]),
        HRFlowable(width="100%", thickness=1.2, color=PAGE_ACCENT, spaceAfter=10),
        Paragraph("<b>Checklist WCAG rápido</b>", S["h3"]),
    ]
    for item in A11Y:
        story.append(Paragraph(f"[&nbsp;&nbsp;]&nbsp;&nbsp;{item}", S["body"]))
    story.append(Spacer(1, 10))
    story.append(Paragraph("<b>Roadmap sugerido</b>", S["h3"]))
    for title, body in ROADMAP:
        story.append(KeepTogether([
            Paragraph(f"· <b>{title}</b>", S["h3"]),
            Paragraph(body, S["body"]),
        ]))
    story += [
        Spacer(1, 12),
        HRFlowable(width="100%", thickness=0.6, color=PAGE_LINE, spaceAfter=6),
        Paragraph("Referências: server/apps/admin/src/{App.tsx,styles.css,GraphViewer.tsx,"
                  "GraphCanvas.tsx,api.ts} · server/crates/gf-server/src/api.rs · "
                  "server/IMPLEMENTATION_CHECKLIST.md · ui-ux-pro-max design engine.",
                  S["small"]),
    ]

    doc.build(story)
    return path


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "server-improvement-proposals.pdf"
    build(out)
    print(f"OK -> {out}")
