"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PanelBoundaryProps {
  title: string;
  children: React.ReactNode;
}

interface PanelBoundaryState {
  error: Error | null;
}

export class PanelBoundary extends React.Component<
  PanelBoundaryProps,
  PanelBoundaryState
> {
  constructor(props: PanelBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): PanelBoundaryState {
    return { error };
  }

  override render() {
    if (this.state.error) {
      return (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive text-base">
              {this.props.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            {this.state.error.message}
          </CardContent>
        </Card>
      );
    }
    return this.props.children;
  }
}
