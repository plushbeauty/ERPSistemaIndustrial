import {qualityTabletModules} from '../quality/qualityTabletModules'
import type {SectorTabletItem} from './types'
export const qualidade:readonly SectorTabletItem[]=qualityTabletModules.map(item=>({...item,badge:undefined}))
