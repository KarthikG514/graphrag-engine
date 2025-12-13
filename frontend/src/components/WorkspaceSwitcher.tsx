// Workspace Switcher Component
// Global workspace selector for TopNav

import { useState } from 'react';
import { useWorkspace, type WorkspaceType } from '../store/useWorkspace';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import {
  GraduationCap,
  Scale,
  Building2,
  Code,
  Plus,
  Settings,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

const workspaceIcons: Record<WorkspaceType, typeof GraduationCap> = {
  research: GraduationCap,
  legal: Scale,
  enterprise: Building2,
  dev: Code,
};

export function WorkspaceSwitcher() {
  const { workspaces, currentWorkspace, setCurrentWorkspace } = useWorkspace();
  const [isOpen, setIsOpen] = useState(false);

  const Icon = currentWorkspace
    ? workspaceIcons[currentWorkspace.type]
    : Building2;

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 min-w-[200px] justify-start">
          <Icon className="h-4 w-4" />
          <span className="flex-1 text-left truncate">
            {currentWorkspace?.name || 'Select Workspace'}
          </span>
          <Badge variant="secondary" className="text-xs">
            {currentWorkspace?.type || 'none'}
          </Badge>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {workspaces.map((workspace) => {
          const WorkspaceIcon = workspaceIcons[workspace.type];
          return (
            <DropdownMenuItem
              key={workspace.id}
              onClick={() => {
                setCurrentWorkspace(workspace.id);
                setIsOpen(false);
              }}
              className="flex items-center gap-2"
            >
              <WorkspaceIcon className="h-4 w-4" />
              <div className="flex-1">
                <div className="font-medium">{workspace.name}</div>
                {workspace.description && (
                  <div className="text-xs text-muted-foreground">
                    {workspace.description}
                  </div>
                )}
              </div>
              {currentWorkspace?.id === workspace.id && (
                <Badge variant="outline" className="text-xs">
                  Active
                </Badge>
              )}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            // TODO: Open workspace creation modal
            setIsOpen(false);
          }}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          <span>Create Workspace</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            // TODO: Open workspace settings
            setIsOpen(false);
          }}
          className="flex items-center gap-2"
        >
          <Settings className="h-4 w-4" />
          <span>Manage Workspaces</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

