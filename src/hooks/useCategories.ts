import { useQuery } from '@tanstack/react-query'
import { fetchCategoryTree, fetchDashboardStats } from '@/services/categories'

export const useCategoryTree = () => useQuery({ queryKey: ['categories', 'tree'], queryFn: fetchCategoryTree })
export const useDashboardStats = () => useQuery({ queryKey: ['dashboard', 'stats'], queryFn: fetchDashboardStats })
