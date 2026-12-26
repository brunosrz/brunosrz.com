# packages

Pacotes compartilhados entre os apps do monorepo, quando existirem.

Cada app mantém suas próprias configurações (`tsconfig.base.json` e
demais configs dentro de `apps/web` e `apps/blog`); não há pacote de
configuração compartilhada. O compartilhamento previsto é de componentes
de UI/tema entre os sites, em pacote próprio criado quando essa etapa
chegar.
