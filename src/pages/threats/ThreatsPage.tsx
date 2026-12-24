import { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/ui/DataTable';
import { LoadError } from '@/components/ui/LoadError';
import { ThreatBadge } from '@/components/ui/ThreatBadge';
import { useThreats } from '@/hooks/useThreats';
import { components } from '@/api/schema';

type EnrichedFlow = components['schemas']['EnrichedFlow'];

const columns: ColumnDef<EnrichedFlow>[] = [
  {
    accessorKey: 'flow.start_time',
    header: 'Timestamp',
    cell: ({ row }) => {
      const date = row.original.flow?.start_time;
      if (!date) return '-';
      return new Date(date).toLocaleString();
    },
  },
  {
    header: 'Source',
    cell: ({ row }) => {
      const flow = row.original.flow;
      if (!flow) return '-';
      return `${flow.src_ip}:${flow.src_port}`;
    },
  },
  {
    id: 'arrow',
    header: '',
    cell: () => <span className="text-zinc-500">→</span>,
  },
  {
    header: 'Destination',
    cell: ({ row }) => {
      const flow = row.original.flow;
      if (!flow) return '-';
      return `${flow.dst_ip}:${flow.dst_port}`;
    },
  },
  {
    accessorKey: 'flow.protocol',
    header: 'Protocol',
  },
  {
    header: 'Threat Score',
    cell: ({ row }) => {
      const srcScore = row.original.src_threat?.threat_score || 0;
      const dstScore = row.original.dst_threat?.threat_score || 0;
      const maxScore = Math.max(srcScore, dstScore);
      return <ThreatBadge score={maxScore} />;
    },
  },
  {
    accessorKey: 'flow.packet_count',
    header: 'Packets',
  },
  {
    accessorKey: 'flow.byte_count',
    header: 'Bytes',
    cell: ({ getValue }) => {
      const bytes = getValue<number>();
      if (!bytes) return '0 B';
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    },
  },
];

export default function ThreatsPage() {
  const { data, isLoading, error } = useThreats();

  if (error) return <LoadError what="threats" error={error} />;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Active Threats</h2>
        <p className="text-zinc-400">
          Aggregated view of all malicious flows and high-threat score findings.
        </p>
      </div>

      <DataTable 
        columns={columns} 
        data={data || []} 
        isLoading={isLoading} 
      />
    </div>
  );
}
