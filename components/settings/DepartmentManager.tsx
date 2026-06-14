"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Trash2, Pencil, Check, X } from "lucide-react";

interface Department {
  id: string;
  orgId: string;
  name: string;
  description: string | null;
  managerId: string | null;
  manager?: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  _count?: {
    groups: number;
    members: number;
  };
}

interface Props {
  orgId: string;
  initialDepartments: Department[];
}

interface EditState {
  name: string;
  description: string;
  managerEmail: string;
}

export function DepartmentManager({ orgId, initialDepartments }: Props) {
  const router = useRouter();
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: "", description: "", managerEmail: "" });
  const [addSaving, setAddSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditState>({ name: "", description: "", managerEmail: "" });
  const [editSaving, setEditSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function resolveManagerId(email: string): Promise<string | null | undefined> {
    if (!email.trim()) return undefined;
    const res = await fetch(`/api/orgs/${orgId}/members`);
    if (!res.ok) return undefined;
    const members: { user: { id: string; email: string } }[] = await res.json();
    const match = members.find((m) => m.user.email.toLowerCase() === email.trim().toLowerCase());
    if (!match) {
      toast.error(`No org member found with email: ${email}`);
      return null;
    }
    return match.user.id;
  }

  async function handleAdd() {
    if (!addForm.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setAddSaving(true);
    try {
      let managerId: string | null | undefined = undefined;
      if (addForm.managerEmail.trim()) {
        managerId = await resolveManagerId(addForm.managerEmail);
        if (managerId === null) return;
      }

      const res = await fetch(`/api/orgs/${orgId}/departments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addForm.name.trim(),
          description: addForm.description.trim() || undefined,
          managerId,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to create department");
      }
      const { department } = await res.json();
      setDepartments((prev) => [...prev, department]);
      setAddForm({ name: "", description: "", managerEmail: "" });
      setShowAdd(false);
      toast.success("Department created");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create department");
    } finally {
      setAddSaving(false);
    }
  }

  function startEdit(dept: Department) {
    setEditingId(dept.id);
    setEditForm({
      name: dept.name,
      description: dept.description ?? "",
      managerEmail: dept.manager?.email ?? "",
    });
  }

  async function handleEdit(deptId: string) {
    if (!editForm.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setEditSaving(true);
    try {
      let managerId: string | null | undefined = undefined;
      if (editForm.managerEmail.trim()) {
        managerId = await resolveManagerId(editForm.managerEmail);
        if (managerId === null) return;
      } else {
        managerId = null;
      }

      const res = await fetch(`/api/orgs/${orgId}/departments/${deptId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name.trim(),
          description: editForm.description.trim() || null,
          managerId,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to update department");
      }
      const updated = await res.json();
      setDepartments((prev) => prev.map((d) => (d.id === deptId ? updated : d)));
      setEditingId(null);
      toast.success("Department updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update department");
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDelete(deptId: string, deptName: string) {
    if (!confirm(`Delete department "${deptName}"? Groups and members will be unassigned.`)) return;
    setDeletingId(deptId);
    try {
      const res = await fetch(`/api/orgs/${orgId}/departments/${deptId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to delete department");
      }
      setDepartments((prev) => prev.filter((d) => d.id !== deptId));
      toast.success("Department deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete department");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Departments</h3>
        <Button size="sm" onClick={() => setShowAdd((v) => !v)}>
          {showAdd ? "Cancel" : "Add Department"}
        </Button>
      </div>

      {showAdd && (
        <Card className="p-4 space-y-3">
          <div className="space-y-1">
            <Label htmlFor="add-name">Name</Label>
            <Input
              id="add-name"
              value={addForm.name}
              onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Engineering"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="add-description">Description</Label>
            <Textarea
              id="add-description"
              value={addForm.description}
              onChange={(e) => setAddForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Optional description"
              rows={2}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="add-manager">Manager Email</Label>
            <Input
              id="add-manager"
              type="email"
              value={addForm.managerEmail}
              onChange={(e) => setAddForm((f) => ({ ...f, managerEmail: e.target.value }))}
              placeholder="manager@example.com"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <Button size="sm" onClick={handleAdd} disabled={addSaving}>
              {addSaving ? "Creating..." : "Create"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {departments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No departments yet.</p>
      ) : (
        <div className="space-y-3">
          {departments.map((dept) => (
            <Card key={dept.id} className="p-4">
              {editingId === dept.id ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Name</Label>
                    <Input
                      value={editForm.name}
                      onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Description</Label>
                    <Textarea
                      value={editForm.description}
                      onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                      rows={2}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Manager Email</Label>
                    <Input
                      type="email"
                      value={editForm.managerEmail}
                      onChange={(e) => setEditForm((f) => ({ ...f, managerEmail: e.target.value }))}
                      placeholder="manager@example.com"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleEdit(dept.id)}
                      disabled={editSaving}
                    >
                      <Check className="h-3.5 w-3.5 mr-1" />
                      {editSaving ? "Saving..." : "Save"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingId(null)}
                    >
                      <X className="h-3.5 w-3.5 mr-1" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-medium">{dept.name}</p>
                    {dept.description && (
                      <p className="text-sm text-muted-foreground">{dept.description}</p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1">
                      {dept.manager && (
                        <span>Manager: {dept.manager.name ?? dept.manager.email}</span>
                      )}
                      {dept._count && (
                        <>
                          <Separator orientation="vertical" className="h-3" />
                          <span>{dept._count.groups} groups</span>
                          <Separator orientation="vertical" className="h-3" />
                          <span>{dept._count.members} members</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => startEdit(dept)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(dept.id, dept.name)}
                      disabled={deletingId === dept.id}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
