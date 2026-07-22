"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { inviteUserAction, updateUserStatusAction } from "@/modules/auth/actions/auth";
import { getInvitableRoles } from "@/lib/permissions/roles";
import {
  USER_ROLE_LABELS,
  type Profile,
  type UserRole,
  type UserStatus,
} from "@/types/auth";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS_LABELS: Record<UserStatus, string> = {
  active: "Ativo",
  invited: "Convidado",
  blocked: "Bloqueado",
  inactive: "Inativo",
};

const STATUS_VARIANT: Record<
  UserStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  active: "default",
  invited: "secondary",
  blocked: "destructive",
  inactive: "outline",
};

type UsersManagerProps = {
  profiles: Profile[];
  currentUser: Profile;
  canManage: boolean;
};

export function UsersManager({
  profiles,
  currentUser,
  canManage,
}: UsersManagerProps) {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("operador_juridico");
  const [isPending, startTransition] = useTransition();

  const invitableRoles = useMemo(
    () => getInvitableRoles(currentUser.role),
    [currentUser.role]
  );

  function resetForm() {
    setFullName("");
    setEmail("");
    setPhone("");
    setRole(invitableRoles[0] ?? "operador_juridico");
  }

  function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      const result = await inviteUserAction({
        fullName,
        email,
        phone: phone || undefined,
        role,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(result.message ?? "Convite enviado.");
      setOpen(false);
      resetForm();
    });
  }

  function handleStatusChange(userId: string, status: UserStatus) {
    startTransition(async () => {
      const result = await updateUserStatusAction({ userId, status });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Status atualizado.");
    });
  }

  return (
    <div>
      <PageHeader
        title="Usuários"
        description="Convites, papéis e status de acesso da organização."
        actions={
          canManage ? (
            <Button
              type="button" size="lg"
              onClick={() => {
                resetForm();
                setOpen(true);
              }}
            >
              Convidar usuário
            </Button>
          ) : null
        }
      />

      <Card className="rounded-2xl border-border/80 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Usuários da organização
          </CardTitle>
          <CardDescription>
            {profiles.length} usuário(s) encontrados.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 bg-muted/60 px-4 py-10 text-center text-sm text-muted-foreground">
              Nenhum usuário carregado. Configure o Supabase e aplique o seed
              para começar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Perfil</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Último acesso</TableHead>
                    {canManage ? <TableHead>Ações</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profiles.map((profile) => (
                    <TableRow key={profile.id}>
                      <TableCell className="font-medium">
                        {profile.full_name}
                        {profile.id === currentUser.id ? (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (você)
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>{profile.email}</TableCell>
                      <TableCell>
                        {USER_ROLE_LABELS[profile.role] ?? profile.role}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[profile.status]}>
                          {STATUS_LABELS[profile.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {profile.last_access_at
                          ? format(
                              new Date(profile.last_access_at),
                              "dd/MM/yyyy HH:mm",
                              { locale: ptBR }
                            )
                          : "—"}
                      </TableCell>
                      {canManage ? (
                        <TableCell>
                          {profile.id === currentUser.id ? (
                            <span className="text-xs text-muted-foreground">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {profile.status !== "active" ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleStatusChange(profile.id, "active")
                                  }
                                >
                                  Ativar
                                </Button>
                              ) : null}
                              {profile.status !== "blocked" ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleStatusChange(profile.id, "blocked")
                                  }
                                >
                                  Bloquear
                                </Button>
                              ) : null}
                              {profile.status !== "inactive" ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  disabled={isPending}
                                  onClick={() =>
                                    handleStatusChange(profile.id, "inactive")
                                  }
                                >
                                  Desativar
                                </Button>
                              ) : null}
                            </div>
                          )}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Convidar usuário</DialogTitle>
            <DialogDescription>
              O convidado receberá um e-mail para definir a senha no primeiro
              acesso.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInvite} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Nome completo</Label>
              <Input
                id="fullName"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inviteEmail">E-mail</Label>
              <Input
                id="inviteEmail"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Telefone (opcional)</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Perfil</Label>
              <Select
                value={role}
                onValueChange={(value) => {
                  if (value) {
                    setRole(value as UserRole);
                  }
                }}
              >
                <SelectTrigger id="role" className="h-11 w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {invitableRoles.map((item) => (
                    <SelectItem key={item} value={item}>
                      {USER_ROLE_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Enviando..." : "Enviar convite"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
