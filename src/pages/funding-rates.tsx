import { ColumnDef } from '@tanstack/react-table'
import { useQuery } from '@tanstack/react-query'
import Layout from '~/layout'
import { TableWithSearch } from '~/components/Table/TableWithSearch'
import { TokenLogo } from '~/components/TokenLogo'
import { fetchJson } from '~/utils/async'
import { AssetSummary, FundingRateColumn } from '~/containers/FundingRates/types'

interface FundingRatesPageProps {
	assets: AssetSummary[]
	columns: FundingRateColumn[]
}

const fetchFundingRates = async (): Promise<FundingRatesPageProps> => fetchJson('/api/funding-rates')

export default function FundingRates() {
	const { data } = useQuery({
		queryKey: ['funding-rates'],
		queryFn: fetchFundingRates
	})

	const assets = data?.assets ?? []
	const columnsData = data?.columns ?? []

	type FundingRateRow = {
		asset: AssetSummary
		rates: Record<string, number | null>
	}

	const rows: FundingRateRow[] = assets.map((asset) => ({
		asset,
		rates: Object.fromEntries(
			columnsData.map((column) => [column.protocol.id, column.rates[asset.symbol] ?? null])
		)
	}))

	const baseExchangeSizes = Object.fromEntries(columnsData.map((column) => [column.protocol.id, 120]))
	const columnSizes: Record<number, { columnSizing: Record<string, number>; columnSizingInfo: Record<string, unknown> }> = {
		0: {
			columnSizing: { asset: 190, ...baseExchangeSizes },
			columnSizingInfo: {}
		},
		1280: {
			columnSizing: {
				asset: 210,
				...Object.fromEntries(columnsData.map((column) => [column.protocol.id, 140]))
			},
			columnSizingInfo: {}
		}
	}

	const columns: ColumnDef<FundingRateRow>[] = [
		{
			id: 'asset',
			header: 'Asset',
			accessorFn: (row) => row.asset.symbol,
			enableSorting: false,
			cell: ({ row }) => (
				<div className="flex items-center gap-2">
					<TokenLogo logo={row.original.asset.logo} fallbackLogo="/icons/placeholder.png" size={28} />
					<div className="flex flex-col leading-tight">
						<span className="font-semibold">{row.original.asset.symbol}</span>
						<span className="text-xs text-(--text-tertiary)">{row.original.asset.name}</span>
					</div>
				</div>
			),
			size: 180
		},
		...columnsData.map((column) => {
			const displayName = column.protocol.name.replace(/\s*perps?$/i, '')
			return {
				id: column.protocol.id,
				enableSorting: false,
				header: () => (
					<div className="flex items-center justify-center gap-2">
						<TokenLogo logo={column.protocol.logo || undefined} fallbackLogo="/icons/placeholder.png" size={18} />
						<span className="text-xs font-medium">{displayName}</span>
					</div>
				),
				accessorFn: (row: FundingRateRow) => row.rates[column.protocol.id] ?? null,
				cell: ({ getValue }) => {
					const value = getValue() as number | null
					const color =
						value == null
							? 'text-(--text-secondary)'
							: value < 0
								? 'text-red-400'
								: 'text-green-400'

					return <span className={`font-mono text-sm ${color}`}>{value == null ? '—' : `${value}%`}</span>
				},
				meta: { align: 'center' as const },
				size: 120
			}
		})
	]

	return (
		<Layout
			title="Funding Rates - DefiLlama"
			description="Funding rate heatmap for perpetual DEXes."
			keywords="funding rates, perpetual dex funding, defillama"
			canonicalUrl="/funding-rates"
		>
			<div className="flex flex-col gap-3">
				<div className="flex flex-col gap-1">
					<h1 className="text-2xl font-semibold">Funding Rate Heatmap</h1>
					<p className="text-(--text-secondary)">
						Data sourced programmatically from the perps adapters; rates are placeholder values until a live feed is
						wired.
					</p>
				</div>
				<TableWithSearch
					data={rows}
					columns={columns}
					placeholder="Search assets..."
					columnToSearch="asset"
					header={`Funding Rates (${assets.length} assets × ${columnsData.length} exchanges)`}
					rowSize={64}
					compact
					sortingState={[]}
					columnSizes={columnSizes}
				/>
			</div>
		</Layout>
	)
}
