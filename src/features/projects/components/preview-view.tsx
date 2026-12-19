
"use client"

import { useState } from "react"
import { Allotment } from "allotment"
import {
  AlertTriangleIcon,
  Loader2Icon,
  RefreshCwIcon,
  TerminalSquareIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { useWebContainer } from "@/features/preview/hooks/use-webcontainer"
import { useproject } from "./hooks/use-projects"
import { Id } from "../../../../convex/_generated/dataModel"
import { PreviewSettingsPopover } from "@/features/preview/components/preview-settings-popover"
import { PreviewTerminal } from "@/features/preview/components/preview-terminal"

const PreviewView = ({ projectId }: { projectId: Id<"projects"> }) => {
  const project = useproject(projectId)

  const [showTerminal, setShowTerminal] = useState(true)

  const {
    error,
    previewUrl,
    restart,
    status,
    terminalOutput,
  } = useWebContainer({
    enabled: true,
    projectId,
    settings: project?.settings,
  })
  console.log("error , previewUrl, restart , status , terminal",error,previewUrl,restart,status,terminalOutput);
  
  const isLoading =
    status === "booting" || status === "installing"

  return (
    <div className="h-full flex flex-col bg-background">

      {/* Header */}
      <div className="h-9 flex items-center border-b bg-sidebar shrink-0">

        <Button
          size="sm"
          variant="ghost"
          className="h-full rounded-none"
          disabled={isLoading}
          onClick={restart}
          title="Restart container"
        >
          <RefreshCwIcon className="size-3" />
        </Button>

        <div className="flex-1 h-full flex items-center px-3 bg-background border-x text-xs text-muted-foreground truncate font-mono">

          {isLoading && (
            <div className="flex items-center gap-1.5">
              <Loader2Icon className="size-3 animate-spin" />

              {status === "booting"
                ? "Starting..."
                : "Installing..."}
            </div>
          )}

          {previewUrl && (
            <span className="truncate">{previewUrl}</span>
          )}

          {!isLoading && !previewUrl && !error && (
            <span>Ready to Preview</span>
          )}

          {error && !isLoading && (
            <span className="text-destructive truncate">
              Preview failed
            </span>
          )}

        </div>

        <Button
          size="sm"
          variant="ghost"
          className="h-full rounded-none"
          title="Toggle terminal"
          onClick={() => setShowTerminal((value) => !value)}
        >
          <TerminalSquareIcon className="size-3" />
        </Button>

        <PreviewSettingsPopover
          projectId={projectId}
          initialValues={project?.settings}
          onSave={restart}
        />

      </div>

      {/* Preview and Terminal */}
      <div className="flex-1 min-h-0">

        <Allotment vertical>

          {/* Browser Preview */}
          <Allotment.Pane>

            {error && (
              <div className="size-full flex items-center justify-center text-muted-foreground">

                <div className="flex flex-col items-center gap-2 max-w-md mx-auto text-center">

                  <AlertTriangleIcon className="size-6" />

                  <p className="text-sm font-medium">
                    {error}
                  </p>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={restart}
                  >
                    <RefreshCwIcon className="size-4" />
                    Restart
                  </Button>

                </div>

              </div>
            )}

            {isLoading && !error && (
              <div className="size-full flex items-center justify-center text-muted-foreground">

                <div className="flex flex-col items-center gap-2 max-w-md mx-auto text-center">

                  <Loader2Icon className="size-6 animate-spin" />

                  <p className="text-sm font-medium">
                    {status === "booting"
                      ? "Starting WebContainer..."
                      : "Installing dependencies..."}
                  </p>

                </div>

              </div>
            )}

            {previewUrl && (
              <iframe
                src={previewUrl}
                className="size-full border-0"
                title="Preview"
              />
            )}

          </Allotment.Pane>

          {/* Terminal */}
          {showTerminal && (
            <Allotment.Pane
              minSize={100}
              maxSize={500}
              preferredSize={200}
            >

              <div className="h-full flex flex-col bg-background border-t">

                <div className="h-7 flex items-center px-3 text-xs gap-1.5 text-muted-foreground border-b border-border/50 shrink-0">

                  <TerminalSquareIcon className="size-3" />

                  terminal

                </div>

                <PreviewTerminal output={terminalOutput} />

              </div>

            </Allotment.Pane>
          )}

        </Allotment>

      </div>

    </div>
  )
}

export default PreviewView
