import { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { GraphEdge, GraphNode } from "../../types";

interface CascadeNetworkProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onNodeSelect?: (node: GraphNode | null) => void;
  pulsingStationIds?: Set<string>;
}

type SimNode = GraphNode & d3.SimulationNodeDatum;
type SimEdge = d3.SimulationLinkDatum<SimNode> & GraphEdge;

const WIDTH = 900;
const HEIGHT = 560;

export default function CascadeNetwork({
  nodes,
  edges,
  onNodeSelect,
  pulsingStationIds,
}: CascadeNetworkProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const pulseSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    pulseSetRef.current = pulsingStationIds ?? new Set();
    if (!svgRef.current) return;
    d3.select(svgRef.current)
      .selectAll<SVGCircleElement, SimNode>("circle.node")
      .attr("stroke", (d) => (pulseSetRef.current.has(d.id) ? "#FBBF24" : "none"))
      .attr("stroke-width", (d) => (pulseSetRef.current.has(d.id) ? 3 : 0));
  }, [pulsingStationIds]);

  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const simNodes: SimNode[] = nodes.map((n) => ({ ...n }));
    const simEdges: SimEdge[] = edges.map((e) => ({ ...e }));

    const degreeById = new Map<string, number>();
    for (const e of simEdges) {
      const s = typeof e.source === "string" ? e.source : (e.source as SimNode).id;
      const t = typeof e.target === "string" ? e.target : (e.target as SimNode).id;
      degreeById.set(s, (degreeById.get(s) ?? 0) + 1);
      degreeById.set(t, (degreeById.get(t) ?? 0) + 1);
    }

    const radiusScale = d3
      .scaleSqrt()
      .domain([0, d3.max(simNodes, (n) => n.avg_daily_trains) ?? 1])
      .range([6, 22]);

    const edgeWidthScale = d3
      .scaleLinear()
      .domain([0, d3.max(simEdges, (e) => e.train_count) ?? 1])
      .range([0.5, 3]);

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const container = svg.append("g");

    svg.call(
      d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.4, 3])
        .on("zoom", (event) => container.attr("transform", event.transform))
    );

    const simulation = d3
      .forceSimulation<SimNode>(simNodes)
      .force(
        "link",
        d3
          .forceLink<SimNode, SimEdge>(simEdges)
          .id((d) => d.id)
          .distance(140)
          .strength(0.05)
      )
      .force("charge", d3.forceManyBody().strength(-620))
      .force("center", d3.forceCenter(WIDTH / 2, HEIGHT / 2))
      .force("x", d3.forceX(WIDTH / 2).strength(0.04))
      .force("y", d3.forceY(HEIGHT / 2).strength(0.04))
      .force("collide", d3.forceCollide<SimNode>((d) => radiusScale(d.avg_daily_trains) + 10))
      .alphaDecay(0.015);

    const link = container
      .append("g")
      .attr("stroke-opacity", 0.35)
      .selectAll("line")
      .data(simEdges)
      .join("line")
      .attr("stroke", (d) => (d.is_high_cascade ? "#F87171" : "#334155"))
      .attr("stroke-width", (d) => edgeWidthScale(d.train_count));

    const drag = d3
      .drag<SVGCircleElement, SimNode>()
      .on("start", (event, d) => {
        if (!event.active) simulation.alphaTarget(0.2).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    const node = container
      .append("g")
      .selectAll<SVGCircleElement, SimNode>("circle")
      .data(simNodes)
      .join("circle")
      .attr("class", "node")
      .attr("r", (d) => radiusScale(d.avg_daily_trains))
      .attr("fill", (d) => d.color)
      .attr("stroke", (d) => (pulseSetRef.current.has(d.id) ? "#FBBF24" : "none"))
      .attr("stroke-width", (d) => (pulseSetRef.current.has(d.id) ? 3 : 0))
      .attr("cursor", "grab")
      .call(drag)
      .on("mouseenter", (_event, d) => onNodeSelect?.(d))
      .on("mouseleave", () => onNodeSelect?.(null));

    const label = container
      .append("g")
      .selectAll("text")
      .data(simNodes)
      .join("text")
      .text((d) => d.station_name)
      .attr("font-size", 9)
      .attr("fill", "#94a3b8")
      .attr("text-anchor", "middle")
      .attr("dy", (d) => -radiusScale(d.avg_daily_trains) - 6)
      .attr("pointer-events", "none");

    simulation.on("tick", () => {
      link
        .attr("x1", (d) => (d.source as SimNode).x ?? 0)
        .attr("y1", (d) => (d.source as SimNode).y ?? 0)
        .attr("x2", (d) => (d.target as SimNode).x ?? 0)
        .attr("y2", (d) => (d.target as SimNode).y ?? 0);

      node.attr("cx", (d) => d.x ?? 0).attr("cy", (d) => d.y ?? 0);
      label.attr("x", (d) => d.x ?? 0).attr("y", (d) => d.y ?? 0);
    });

    return () => {
      simulation.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, edges]);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="h-[560px] w-full rounded-lg bg-slate-950"
    />
  );
}
