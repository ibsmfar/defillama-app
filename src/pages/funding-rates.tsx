import { ColumnDef } from '@tanstack/react-table'
import { maxAgeForNext } from '~/api'
import Layout from '~/layout'
import { TableWithSearch } from '~/components/Table/TableWithSearch'
import { TokenLogo } from '~/components/TokenLogo'
import { withPerformanceLogging } from '~/utils/perf'
import { buildMockFundingRates, fetchAssetsFromPerps, fetchPerpsExchanges } from '~/containers/FundingRates/queries'
import { AssetSummary, ExchangeSummary, FundingRateRow } from '~/containers/FundingRates/types'

interface FundingRatesPageProps {
	exchanges: ExchangeSummary[]
	assets: AssetSummary[]
	rows: FundingRateRow[]
}

export const getStaticProps = withPerformanceLogging('funding-rates', async () => {
	const [exchanges, assets] = await Promise.all([fetchPerpsExchanges(8), fetchAssetsFromPerps(20)])

	const rows = buildMockFundingRates(assets, exchanges)

	return {
		props: { exchanges, assets, rows },
		revalidate: maxAgeForNext([22])
	}
})

export default function FundingRates({ exchanges, assets, rows }: FundingRatesPageProps) {
	const baseExchangeSizes = Object.fromEntries(exchanges.map((ex) => [ex.id, 120]))
	const columnSizes: Record<number, { columnSizing: Record<string, number>; columnSizingInfo: Record<string, unknown> }> = {
		0: {
			columnSizing: { asset: 190, ...baseExchangeSizes },
			columnSizingInfo: {}
		},
		1280: {
			columnSizing: {
				asset: 210,
				...Object.fromEntries(exchanges.map((ex) => [ex.id, 140]))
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
		...exchanges.map((exchange) => {
			const displayName = exchange.name.replace(/\s*perps?$/i, '')
			return {
				id: exchange.id,
				enableSorting: false,
				header: () => (
					<div className="flex items-center justify-center gap-2">
						<TokenLogo logo={exchange.logo || undefined} fallbackLogo="/icons/placeholder.png" size={18} />
						<span className="text-xs font-medium">{displayName}</span>
					</div>
				),
				accessorFn: (row: FundingRateRow) => row.rates[exchange.id] ?? '—',
				cell: ({ getValue }) => {
					const value = getValue() as string
					const color =
						!value || value === '—'
							? 'text-(--text-secondary)'
							: value.startsWith('-')
								? 'text-red-400'
								: 'text-green-400'

					return <span className={`font-mono text-sm ${color}`}>{value || '—'}</span>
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
					header={`Funding Rates (${assets.length} assets × ${exchanges.length} exchanges)`}
					rowSize={64}
					compact
					sortingState={[]}
					columnSizes={columnSizes}
				/>
			</div>
		</Layout>
	)
}
