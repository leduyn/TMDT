"""Download Vietnam admin boundary GeoJSON for point-in-polygon enrichment."""

import sys
import os
import argparse

DEFAULT_OUTPUT = "vietnam_boundaries.geojson"


def main():
    parser = argparse.ArgumentParser(
        description="Download & build Vietnam admin boundary GeoJSON from dvhcvn"
    )
    parser.add_argument(
        "--output", default=DEFAULT_OUTPUT, help="Output GeoJSON file path"
    )
    parser.add_argument(
        "--gis-dir",
        default=None,
        help="Local directory with pre-downloaded province GIS JSON files (skips network)",
    )
    args = parser.parse_args()

    # Reuse the build_geojson logic from import_osm_addresses
    from import_osm_addresses import AdminBoundaries

    success = AdminBoundaries.build_geojson(args.output, gis_dir=args.gis_dir)
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
