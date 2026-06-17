import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Install zod for schema validation
// npm install zod

// --- Create the MCP server ---
const server = new McpServer({
  name: "dev-tools-server",
  version: "1.0.0",
});

// --- Tool 1: get_project_info ---
server.tool(
  "get_project_info",
  "Returns metadata about a software project including name, stack, and description",
  {
    projectName: z.string().describe("The name of the project"),
  },
  async ({ projectName }) => {
    // In a real server this could read from a config file or database
    const projects = {
      "kanban-react-app": {
        name: "Kanban React App",
        stack: "React, Vite, Tailwind CSS",
        description: "A drag-and-drop Kanban board with localStorage persistence",
        github: "github.com/tanudi/kanban-react-app",
        live: "kanban-react-app.vercel.app",
      },
      "ai-task-breakdown": {
        name: "AI Task Breakdown Tool",
        stack: "React, Vite, Anthropic Claude API",
        description: "AI-powered tool that breaks features into dev tasks with time estimates",
        github: "github.com/tanudi/ai-task-breakdown",
        live: "task-breakdown-one.vercel.app",
      },
    };

    const project = projects[projectName.toLowerCase().replace(/\s+/g, "-")];

    if (!project) {
      return {
        content: [
          {
            type: "text",
            text: `No project found with name "${projectName}". Available projects: ${Object.keys(projects).join(", ")}`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(project, null, 2),
        },
      ],
    };
  }
);

// --- Tool 2: generate_git_commit_message ---
server.tool(
  "generate_git_commit_message",
  "Generates a conventional commit message from a description of changes",
  {
    changeDescription: z.string().describe("A plain English description of what changed"),
    type: z
      .enum(["feat", "fix", "docs", "refactor", "chore", "test"])
      .describe("The type of change"),
    scope: z.string().optional().describe("The scope of the change, e.g. auth, dashboard"),
  },
  async ({ changeDescription, type, scope }) => {
    const scopePart = scope ? `(${scope})` : "";
    
    // Summarise the description into a short commit subject
    const words = changeDescription.toLowerCase().split(" ");
    const subject = words.slice(0, 8).join(" ");
    
    const commitMessage = `${type}${scopePart}: ${subject}

${changeDescription}`;

    return {
      content: [
        {
          type: "text",
          text: commitMessage,
        },
      ],
    };
  }
);

// --- Tool 3: estimate_task_time ---
server.tool(
  "estimate_task_time",
  "Estimates how long a development task will take based on description and complexity",
  {
    taskDescription: z.string().describe("Description of the development task"),
    complexity: z
      .enum(["low", "medium", "high"])
      .describe("Complexity level of the task"),
    developerLevel: z
      .enum(["junior", "mid", "senior"])
      .describe("Experience level of the developer"),
  },
  async ({ taskDescription, complexity, developerLevel }) => {
    const baseHours = { low: 2, medium: 6, high: 16 };
    const levelMultiplier = { junior: 1.8, mid: 1.0, senior: 0.6 };

    const base = baseHours[complexity];
    const multiplier = levelMultiplier[developerLevel];
    const estimated = Math.round(base * multiplier);
    const range = `${estimated}–${Math.round(estimated * 1.3)} hours`;

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              task: taskDescription,
              complexity,
              developerLevel,
              estimate: range,
              note:
                estimated > 8
                  ? "Consider breaking this into smaller subtasks"
                  : "This fits comfortably in a single sprint day",
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// --- Start the server using stdio transport ---
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("MCP server running on stdio");