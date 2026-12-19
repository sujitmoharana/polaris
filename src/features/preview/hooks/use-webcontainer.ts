import { useCallback, useEffect, useRef, useState } from "react";
import { WebContainer } from "@webcontainer/api";

import { 
  buildTreeFile,
  getFilePath
} from "@/features/preview/utils/file-tree";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useFiles } from "@/features/projects/components/hooks/use-files";

// Singleton WebContainer instance
let webcontainerInstance: WebContainer | null = null;
let bootPromise: Promise<WebContainer> | null = null;

const getWebContainer = async (): Promise<WebContainer> => {
  console.log("webcontainerInstance",webcontainerInstance);
  if (webcontainerInstance) {
    return webcontainerInstance;
  }
  console.log("bootPromise",bootPromise);
  if (!bootPromise) {
    bootPromise = WebContainer.boot({ coep: "credentialless" });
  }

  webcontainerInstance = await bootPromise;
  console.log("webcontainerInstance",webcontainerInstance);
  return webcontainerInstance;
};

const teardownWebContainer = () => {
  if (webcontainerInstance) {
    console.log("webcontainerInstance",webcontainerInstance);
    webcontainerInstance.teardown();
    console.log("webcontainerInstance.teardown()",webcontainerInstance.teardown());
    webcontainerInstance = null;
  }
  bootPromise = null;
};

interface UseWebContainerProps {
  projectId: Id<"projects">;
  enabled: boolean;
  settings?: {
    installCommand?: string;
    devCommand?: string;
  };
};

export const useWebContainer = ({
  projectId,
  enabled,
  settings,
}: UseWebContainerProps) => {
  const [status, setStatus] = useState<"idle" | "booting" | "installing" | "running" | "error">("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restartKey, setRestartKey] = useState(0);
  const [terminalOutput, setTerminalOutput] = useState("");

  const containerRef = useRef<WebContainer | null>(null);
  const hasStartedRef = useRef(false);

  // Fetch files from Convex (auto-updates on changes)
  const files = useFiles(projectId);
   console.log("files",files);
  // Initial boot and mount
  useEffect(() => {
    console.log("enabled",enabled);
    console.log("hasStartedRef.current",hasStartedRef.current);
    if (!enabled || !files || files.length === 0 || hasStartedRef.current) {
      return;
    }

    hasStartedRef.current = true;

    const start = async () => {
      try {
        setStatus("booting");
        setError(null);
        setTerminalOutput("");

        const appendOutput = (data: string) => {
          setTerminalOutput((prev) => prev + data);
          console.log("terminaloutput",terminalOutput);
        };

        const container = await getWebContainer();
        console.log("container",container);
        containerRef.current = container;
        console.log("containerRef.current",containerRef.current);
        const fileTree = buildTreeFile(files);
        console.log("filetree",fileTree);
      await container.mount(fileTree);
       console.log("container-mount",container.mount(fileTree));
        container.on("server-ready", (_port, url) => {
          setPreviewUrl(url);
          setStatus("running");
        });

        setStatus("installing");

        // Parse install command (default: npm install)
        const installCmd = settings?.installCommand || "npm install";
        console.log("installcmd",installCmd);
        const [installBin, ...installArgs] = installCmd.split(" ");
        console.log("installbin",installBin);
        console.log("installargs",installArgs);

        appendOutput(`$ ${installCmd}\n`)
        const installProcess = await container.spawn(installBin, installArgs);
        console.log("installProcess",installProcess);
        installProcess.output.pipeTo(
          new WritableStream({
            write(data) {
              appendOutput(data);
            },
          })
        );
        
        const installExitCode = await installProcess.exit;
       console.log("installExitcode",installExitCode);
        if (installExitCode !== 0) {
          throw new Error(
            `${installCmd} failed with code ${installExitCode}`
          );
        }

        // Parse dev command (default: npm run dev)
        const devCmd = settings?.devCommand || "npm run dev";
        console.log("devcommand",devCmd);
        
        const [devBin, ...devArgs] = devCmd.split(" ");
        console.log("devbin",devBin);
        console.log("devargs",devArgs);
            
        appendOutput(`\n$ ${devCmd}\n`);
        const devProcess = await container.spawn(devBin, devArgs);
        console.log("devprocess",devProcess);
        devProcess.output.pipeTo(
          new WritableStream({
            write(data) {
              appendOutput(data);
            },
          })
        );
        
      } catch (error) {
        setError(error instanceof Error ? error.message : "Unknown error");
        setStatus("error");
      }
    };

    start();
  }, [
    enabled,
    files,
    restartKey,
    settings?.devCommand,
    settings?.installCommand,
  ]);

  // Sync file changes (hot-reload)
  useEffect(() => {
    const container = containerRef.current;
    console.log("container",container);
    console.log("file",files);
    console.log("status",status);
    
    if (!container || !files || status !== "running") return;

    const filesMap = new Map(files.map((f) => [f._id, f]));
    
    for (const file of files) {
      if (file.type !== "file" || file.storageId || !file.content) continue;

      const filePath = getFilePath(file, filesMap);
      console.log("filepath",filePath);
      container.fs.writeFile(filePath, file.content);
    }
  }, [files, status]);

  // Reset when disabled
  useEffect(() => {
    if (!enabled) {
      hasStartedRef.current = false;
      setStatus("idle");
      setPreviewUrl(null);
      setError(null);
    }
  }, [enabled]);

  // Restart the entire WebContainer process
  const restart = useCallback(() => {
    teardownWebContainer();
    containerRef.current = null;
    hasStartedRef.current = false;
    setStatus("idle");
    setPreviewUrl(null);
    setError(null);
    setRestartKey((k) => k + 1);
  }, []);

  return {
    status,
    previewUrl,
    error,
    restart,
    terminalOutput,
  };
};
