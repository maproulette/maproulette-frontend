import { describe, expect, it } from 'vitest'
import type { Bbox2D } from '@/types/Map'
import {
  bboxOf,
  boundsOf,
  center,
  contains,
  coverage,
  fromView,
  intersect,
  lngWidth,
  sameBbox,
  spansAllLongitudes,
  unwrap,
} from './bbox'

const view = ([west, south, east, north]: Bbox2D) => ({
  getWest: () => west,
  getSouth: () => south,
  getEast: () => east,
  getNorth: () => north,
})

describe('fromView', () => {
  it.each([
    ['an ordinary view', [-100, 30, -90, 40], [-100, 30, -90, 40]],
    ['a view on the next copy of the world', [250, 10, 260, 20], [-110, 10, -100, 20]],
    ['a view two copies west', [-560, 10, -530, 20], [160, 10, -170, 20]],
    ['a view across the antimeridian', [170, -20, 190, -10], [170, -20, -170, -10]],
    ['a view ending at 180', [170, 0, 180, 10], [170, 0, 180, 10]],
    ['a view starting at 180', [180, 0, 190, 10], [-180, 0, -170, 10]],
    ['a view exactly 360 wide', [-200, -60, 160, 70], [-180, -60, 180, 70]],
    ['a view wider than the world', [-300, -85, 300, 85], [-180, -85, 180, 85]],
  ] as [string, Bbox2D, Bbox2D][])('wraps %s', (_, raw, expected) => {
    expect(fromView(view(raw))).toEqual(expected)
  })

  it('clamps latitudes to the poles', () => {
    expect(fromView(view([0, -95, 10, 95]))).toEqual([0, -90, 10, 90])
  })
})

describe('spansAllLongitudes', () => {
  it('is true only for a box from -180 to 180', () => {
    expect(spansAllLongitudes([-180, 0, 180, 10])).toBe(true)
    expect(spansAllLongitudes([-179, 0, 180, 10])).toBe(false)
    expect(spansAllLongitudes([180, 0, -180, 10])).toBe(false)
  })
})

describe('lngWidth, unwrap and center', () => {
  it('measure a crossing box the short way round', () => {
    const box: Bbox2D = [170, -20, -170, -10]
    expect(lngWidth(box)).toBe(20)
    expect(unwrap(box)).toEqual([170, -20, 190, -10])
    expect(center(box)).toEqual([-180, -15])
  })

  it('leave an ordinary box alone', () => {
    const box: Bbox2D = [-100, 30, -90, 40]
    expect(lngWidth(box)).toBe(10)
    expect(unwrap(box)).toBe(box)
    expect(center(box)).toEqual([-95, 35])
  })
})

describe('contains', () => {
  it('includes the edges', () => {
    expect(contains([-100, 30, -90, 40], [-100, 40])).toBe(true)
    expect(contains([-100, 30, -90, 40], [-89.9, 35])).toBe(false)
  })

  it('handles a box across the antimeridian', () => {
    const box: Bbox2D = [170, -20, -170, -10]
    expect(contains(box, [175, -15])).toBe(true)
    expect(contains(box, [-175, -15])).toBe(true)
    expect(contains(box, [0, -15])).toBe(false)
    expect(contains(box, [175, 0])).toBe(false)
  })
})

describe('boundsOf', () => {
  it('is null for no points', () => {
    expect(boundsOf([])).toBeNull()
  })

  it('is a zero-size box around a single point', () => {
    expect(boundsOf([[10, 20]])).toEqual([10, 20, 10, 20])
  })

  it('stays on one side of the antimeridian when that is narrower', () => {
    expect(
      boundsOf([
        [-100, 30],
        [-90, 40],
        [-95, 35],
      ])
    ).toEqual([-100, 30, -90, 40])
  })

  it('wraps points on another copy of the world', () => {
    expect(
      boundsOf([
        [175, -18],
        [185, -16],
      ])
    ).toEqual([175, -18, -175, -16])
  })

  it('crosses the antimeridian when that is narrower', () => {
    expect(
      boundsOf([
        [178, -18],
        [-179, -16],
        [177, -17],
      ])
    ).toEqual([177, -18, -179, -16])
  })
})

describe('bboxOf', () => {
  it('finds a crossing box for a place split at the antimeridian', () => {
    const fiji = {
      type: 'MultiPolygon' as const,
      coordinates: [
        [
          [
            [177, -18],
            [180, -18],
            [180, -16],
            [177, -16],
            [177, -18],
          ],
        ],
        [
          [
            [-180, -17],
            [-179, -17],
            [-179, -16],
            [-180, -16],
            [-180, -17],
          ],
        ],
      ],
    }
    expect(bboxOf(fiji)).toEqual([177, -18, -179, -16])
  })
})

describe('intersect', () => {
  it('is the overlap of two ordinary boxes', () => {
    expect(intersect([-100, 30, -90, 40], [-95, 35, -85, 45])).toEqual([-95, 35, -90, 40])
  })

  it('is null when the boxes are apart', () => {
    expect(intersect([-100, 30, -90, 40], [-80, 30, -70, 40])).toBeNull()
    expect(intersect([-100, 30, -90, 40], [-95, 50, -85, 60])).toBeNull()
  })

  it('counts boxes that touch, and boxes with no area', () => {
    expect(intersect([-100, 30, -90, 40], [-90, 30, -80, 40])).toEqual([-90, 30, -90, 40])
    expect(intersect([-100, 30, -90, 40], [-95, 35, -95, 35])).toEqual([-95, 35, -95, 35])
  })

  it('handles a box across the antimeridian on either side', () => {
    const crossing: Bbox2D = [170, -20, -170, -10]
    expect(intersect(crossing, [175, -30, 180, 0])).toEqual([175, -20, 180, -10])
    expect(intersect([-180, -30, -175, 0], crossing)).toEqual([-180, -20, -175, -10])
    expect(intersect(crossing, [0, -20, 10, -10])).toBeNull()
  })

  it('keeps a crossing overlap of two crossing boxes in one piece', () => {
    expect(intersect([170, -20, -170, -10], [175, -15, -160, 0])).toEqual([175, -15, -170, -10])
  })

  it('treats a box spanning all longitudes as containing everything', () => {
    expect(intersect([-180, -85, 180, 85], [170, -20, -170, -10])).toEqual([170, -20, -170, -10])
  })

  it('is the smallest box around both overlaps when wide boxes meet twice', () => {
    // [170 .. 160] covers everything but 160..170, so [150, 180] overlaps it twice
    expect(intersect([170, 0, 160, 10], [150, 0, 180, 10])).toEqual([150, 0, 180, 10])
  })
})

describe('coverage', () => {
  it('is the share of the area inside the box', () => {
    expect(coverage([-100, 30, -95, 40], [-100, 30, -90, 40])).toBe(0.5)
    expect(coverage([-120, 0, -80, 50], [-100, 30, -90, 40])).toBe(1)
    expect(coverage([0, 0, 10, 10], [-100, 30, -90, 40])).toBe(0)
  })

  it('counts an area with no width or height as covered if the box reaches it', () => {
    expect(coverage([-100, 30, -90, 40], [-95, 35, -95, 35])).toBe(1)
  })

  it('handles areas and boxes across the antimeridian', () => {
    expect(coverage([170, -20, 180, -10], [170, -20, -170, -10])).toBe(0.5)
    expect(coverage([170, -20, -170, -10], [175, -20, -175, -10])).toBe(1)
  })
})

describe('sameBbox', () => {
  it('allows for rounding', () => {
    expect(sameBbox([-100, 30, -90, 40], [-100.00005, 30, -90, 40])).toBe(true)
    expect(sameBbox([-100, 30, -90, 40], [-100.001, 30, -90, 40])).toBe(false)
  })
})
