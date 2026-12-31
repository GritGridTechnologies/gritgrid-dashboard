"use client";

import { useState } from "react";
import type { Employee } from "@/lib/domain/types";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/overlay";
import { EmployeeForm } from "@/components/modules/employee-form";

export function EmployeeEditButton({
  employee,
  departments,
  canManage,
  permissionMessage,
}: {
  employee: Employee;
  departments: string[];
  canManage: boolean;
  permissionMessage: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Edit employee
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Edit employee"
        description="Changes are validated on the server and sent to the authenticated backend."
      >
        <EmployeeForm
          employee={employee}
          departments={departments}
          canManage={canManage}
          permissionMessage={permissionMessage}
          onCancel={() => setOpen(false)}
          onSaved={() => setOpen(false)}
        />
      </Drawer>
    </>
  );
}
