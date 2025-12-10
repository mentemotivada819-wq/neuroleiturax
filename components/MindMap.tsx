
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { MindMapNode } from '../types';
import { Download } from 'lucide-react';

interface MindMapProps {
  data: MindMapNode;
}

export const MindMap: React.FC<MindMapProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!data || !svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = 600;
    const marginTop = 40;
    const marginRight = 40;
    const marginBottom = 40;
    const marginLeft = 80;

    // Clear previous
    d3.select(svgRef.current).selectAll("*").remove();

    const root = d3.hierarchy<MindMapNode>(data);
    const dx = 40; // vertical spacing
    const dy = width / (root.height + 2); // horizontal spacing

    const tree = d3.tree<MindMapNode>().nodeSize([dx, dy]);
    tree(root);

    let x0 = Infinity;
    let x1 = -Infinity;
    root.each((d: any) => {
      if (d.x > x1) x1 = d.x;
      if (d.x < x0) x0 = d.x;
    });

    const svg = d3.select(svgRef.current)
        .attr("viewBox", [0, 0, width, x1 - x0 + dx * 2].join(" "))
        .style("width", "100%")
        .style("height", "auto")
        .style("font", "12px sans-serif")
        .style("user-select", "none");

    const g = svg.append("g")
        .attr("transform", `translate(${marginLeft},${dx - x0})`);

    // Links
    g.append("g")
      .attr("fill", "none")
      .attr("stroke", "#06b6d4") // Neuro Cyan
      .attr("stroke-opacity", 0.6)
      .attr("stroke-width", 1.5)
      .selectAll("path")
      .data(root.links())
      .join("path")
        .attr("d", d3.linkHorizontal<any, any>()
            .x(d => d.y)
            .y(d => d.x));

    // Nodes
    const node = g.append("g")
      .attr("stroke-linejoin", "round")
      .attr("stroke-width", 3)
      .selectAll("g")
      .data(root.descendants())
      .join("g")
      .attr("transform", d => `translate(${d.y},${d.x})`);

    node.append("circle")
      .attr("fill", d => d.children ? "#0f172a" : "#10b981") // Dark for parent, Emerald for leaf
      .attr("stroke", "#8b5cf6") // Purple border
      .attr("r", 6);

    node.append("text")
      .attr("dy", "0.31em")
      .attr("x", d => d.children ? -10 : 10)
      .attr("text-anchor", d => d.children ? "end" : "start")
      .text(d => d.data.name)
      .attr("fill", "#e2e8f0")
      .style("font-weight", d => d.depth === 0 ? "bold" : "normal")
      .clone(true).lower()
      .attr("stroke", "#0f172a")
      .attr("stroke-width", 3);

  }, [data]);

  const handleDownloadImage = () => {
      if (!svgRef.current) return;
      
      const svgData = new XMLSerializer().serializeToString(svgRef.current);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const img = new Image();

      // Basic sizing based on viewBox
      const svgSize = svgRef.current.getBoundingClientRect();
      canvas.width = svgSize.width * 2; // High res
      canvas.height = svgSize.height * 2;

      // Add simple black background for PNG
      if (ctx) {
        ctx.fillStyle = "#121212";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      img.setAttribute("src", "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData))));
      
      img.onload = () => {
          if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              const pngFile = canvas.toDataURL("image/png");
              const link = document.createElement('a');
              link.download = `MindMap_${data.name}.png`;
              link.href = pngFile;
              link.click();
          }
      };
  };

  return (
    <div ref={containerRef} className="w-full bg-neuro-900 rounded-xl border border-neuro-700 overflow-hidden shadow-2xl relative">
      <div className="bg-neuro-800 p-2 text-xs text-neuro-cyan uppercase tracking-widest font-bold border-b border-neuro-700 flex justify-between items-center">
        <span>Mapa Mental Estruturado (Visualização Neural)</span>
        <button 
            onClick={handleDownloadImage} 
            className="flex items-center gap-1 bg-neuro-900 hover:bg-neuro-700 px-2 py-1 rounded text-white border border-neuro-700 transition-colors"
            title="Baixar Imagem PNG"
        >
            <Download size={12} /> PNG
        </button>
      </div>
      <svg ref={svgRef} className="w-full h-[600px]"></svg>
    </div>
  );
};