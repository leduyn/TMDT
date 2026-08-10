import json
import sys
import os
import argparse
import re
import time
from datetime import datetime

sys.stdout.reconfigure(encoding="utf-8")

DEFAULT_DB_URL = "postgresql://postgres:123456@localhost:5432/vinago_db"
DEFAULT_INPUT_DIR = "osm_addresses"
DEFAULT_BATCH_SIZE = 500
DEFAULT_BOUNDARY_FILE = "vietnam_boundaries.geojson"


class AdminBoundaries:
    def __init__(self, geojson_path):
        from shapely.geometry import shape, Point
        from shapely import STRtree

        print(f"Loading admin boundaries from {geojson_path}...")
        with open(geojson_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        features = data.get("features", [])
        print(f"  Total features: {len(features)}")

        self.geoms = []
        self.props = []
        for feat in features:
            geom = shape(feat["geometry"])
            self.geoms.append(geom)
            self.props.append(feat.get("properties", {}))
        self.tree = STRtree(self.geoms)

    def lookup(self, lon, lat):
        from shapely.geometry import Point

        p = Point(lon, lat)
        candidates = self.tree.query(p)
        if len(candidates) == 0:
            return None
        # Check all candidates in order of admin level (most specific first)
        best = None
        best_level = -1
        for idx in candidates:
            geom = self.geoms[idx]
            if geom.contains(p):
                props = self.props[idx]
                level = props.get("admin_level", 2)
                if level > best_level:
                    best_level = level
                    best = props
        return best

    @staticmethod
    def build_geojson(output_path, gis_dir=None):
        """Download all province GIS files from dvhcvn and combine into a single GeoJSON."""
        import requests

        if gis_dir and os.path.isdir(gis_dir):
            print(f"Loading GIS files from {gis_dir}...")
            province_codes = sorted(
                f.replace(".json", "")
                for f in os.listdir(gis_dir)
                if f.endswith(".json")
            )
        else:
            print("Fetching province list from dvhcvn API...")
            resp = requests.get(
                "https://api.github.com/repos/daohoangson/dvhcvn/contents/data/gis",
                timeout=30,
            )
            resp.raise_for_status()
            province_codes = sorted(
                item["name"].replace(".json", "")
                for item in resp.json()
                if item["name"].endswith(".json")
                and item["name"] != "level1s_bbox.json"
            )

        features = []
        total = len(province_codes)
        for i, pcode in enumerate(province_codes, 1):
            print(f"  [{i}/{total}] Province {pcode}...")
            if gis_dir and os.path.isdir(gis_dir):
                filepath = os.path.join(gis_dir, f"{pcode}.json")
                with open(filepath, "r", encoding="utf-8") as f:
                    province_data = json.load(f)
            else:
                url = f"https://raw.githubusercontent.com/daohoangson/dvhcvn/master/data/gis/{pcode}.json"
                resp = requests.get(url, timeout=60)
                resp.raise_for_status()
                province_data = resp.json()

            province_name = province_data["name"]

            # Add province-level feature
            features.append(
                {
                    "type": "Feature",
                    "geometry": {
                        "type": province_data["type"],
                        "coordinates": province_data["coordinates"],
                    },
                    "properties": {
                        "admin_level": 1,
                        "province_code": pcode,
                        "province_name": province_name,
                        "name": province_name,
                    },
                }
            )

            # Add district-level features
            for dist in province_data.get("level2s", []):
                features.append(
                    {
                        "type": "Feature",
                        "geometry": {
                            "type": dist["type"],
                            "coordinates": dist["coordinates"],
                        },
                        "properties": {
                            "admin_level": 2,
                            "province_code": pcode,
                            "province_name": province_name,
                            "district_id": dist.get("level2_id"),
                            "district_name": dist["name"],
                            "name": dist["name"],
                        },
                    }
                )

        fc = {"type": "FeatureCollection", "features": features}
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(fc, f, ensure_ascii=False)
        mb = os.path.getsize(output_path) / 1024 / 1024
        print(f"Saved {len(features)} features to {output_path} ({mb:.1f} MB)")
        return True


def slugify(s):
    s = s.lower().strip()
    s = re.sub(r"[^\w\s-]", "", s)
    s = re.sub(r"[\s_]+", "-", s)
    return s


def remove_diacritics(s):
    if not s:
        return ""
    vietnamese_map = {
        "à": "a",
        "á": "a",
        "ả": "a",
        "ã": "a",
        "ạ": "a",
        "ă": "a",
        "ằ": "a",
        "ắ": "a",
        "ẳ": "a",
        "ẵ": "a",
        "ặ": "a",
        "â": "a",
        "ầ": "a",
        "ấ": "a",
        "ẩ": "a",
        "ẫ": "a",
        "ậ": "a",
        "đ": "d",
        "è": "e",
        "é": "e",
        "ẻ": "e",
        "ẽ": "e",
        "ẹ": "e",
        "ê": "e",
        "ề": "e",
        "ế": "e",
        "ể": "e",
        "ễ": "e",
        "ệ": "e",
        "ì": "i",
        "í": "i",
        "ỉ": "i",
        "ĩ": "i",
        "ị": "i",
        "ò": "o",
        "ó": "o",
        "ỏ": "o",
        "õ": "o",
        "ọ": "o",
        "ô": "o",
        "ồ": "o",
        "ố": "o",
        "ổ": "o",
        "ỗ": "o",
        "ộ": "o",
        "ơ": "o",
        "ờ": "o",
        "ớ": "o",
        "ở": "o",
        "ỡ": "o",
        "ợ": "o",
        "ù": "u",
        "ú": "u",
        "ủ": "u",
        "ũ": "u",
        "ụ": "u",
        "ư": "u",
        "ừ": "u",
        "ứ": "u",
        "ử": "u",
        "ữ": "u",
        "ự": "u",
        "ỳ": "y",
        "ý": "y",
        "ỷ": "y",
        "ỹ": "y",
        "ỵ": "y",
    }
    result = []
    for c in s:
        lc = c.lower()
        replacement = vietnamese_map.get(lc)
        if replacement:
            result.append(replacement if c.islower() else replacement.upper())
        else:
            result.append(c)
    return "".join(result)


def get_tag(tags, *keys):
    for key in keys:
        val = tags.get(key)
        if val and str(val).strip():
            return str(val).strip()
    return None


def get_street_or_place(tags):
    """Return addr:street if available, otherwise addr:place."""
    return get_tag(tags, "addr:street") or get_tag(tags, "addr:place")


def assemble_full_address(el, tags=None):
    if tags is None:
        tags = el.get("tags") or {}
    parts = []
    hn = get_tag(tags, "addr:housenumber")
    st = get_street_or_place(tags)
    ward = get_tag(tags, "addr:ward", "addr:subdistrict", "addr:hamlet")
    district = get_tag(tags, "addr:district", "addr:county")
    city = get_tag(tags, "addr:city", "addr:province")
    if hn and st:
        parts.append(f"{hn} {st}")
    elif st:
        parts.append(st)
    elif hn:
        parts.append(hn)
    if ward:
        parts.append(ward)
    if district:
        parts.append(district)
    if city:
        parts.append(city)
    return ", ".join(parts) if parts else None


def extract_coords(el):
    center = el.get("center")
    if center:
        return center.get("lon"), center.get("lat")
    return el.get("lon"), el.get("lat")


def process_file(filepath, db_url, batch_size, conn, boundaries=None):
    import psycopg2
    from psycopg2.extras import execute_values

    filename = os.path.basename(filepath)

    # Extract province info from filename: {code}_{slug}.json
    province_code = None
    province_name_from_file = None
    base = filename.replace(".json", "")
    if "_" in base:
        code_str, _ = base.split("_", 1)
        if code_str.isdigit():
            province_code = int(code_str)

    print(f"  Reading {filename}...")
    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)

    # Look up province name from DB if we have the code
    if province_code is not None:
        cur = conn.cursor()
        cur.execute(
            "SELECT name FROM legacy_provinces WHERE code = %s", (province_code,)
        )
        row = cur.fetchone()
        if row:
            province_name_from_file = row[0]
        cur.close()

    elements = data.get("elements", [])
    if not elements:
        print(f"  [SKIP] No elements in {filename}")
        return 0

    rows = []
    skipped = 0
    for el in elements:
        tags = el.get("tags") or {}
        hn = get_tag(tags, "addr:housenumber")
        st = get_street_or_place(tags)

        if not hn and not st:
            skipped += 1
            continue

        lon, lat = extract_coords(el)
        if lon is None or lat is None:
            skipped += 1
            continue

        osm_id = f"{el['type']}/{el['id']}"
        full_addr = assemble_full_address(el, tags)
        if not full_addr:
            skipped += 1
            continue

        ward = get_tag(tags, "addr:ward", "addr:subdistrict", "addr:hamlet")
        district = get_tag(tags, "addr:district", "addr:county")
        city = get_tag(tags, "addr:city", "addr:province") or province_name_from_file
        province_code_val = province_code

        # Enrich missing ward/district/city from admin boundary data
        if boundaries is not None and (not ward or not district or not city):
            result = boundaries.lookup(lon, lat)
            if result:
                boundaries_province = result.get("province_name")
                boundaries_district = result.get("district_name")
                if not city and boundaries_province:
                    city = boundaries_province
                if not district and boundaries_district:
                    district = boundaries_district
                if not ward and result.get("ward_name"):
                    ward = result["ward_name"]

        # Build full address, append province from file if not already in tags
        if province_name_from_file and (
            not get_tag(tags, "addr:city", "addr:province")
        ):
            if province_name_from_file not in (full_addr or ""):
                full_addr = (
                    (full_addr + ", " + province_name_from_file)
                    if full_addr
                    else province_name_from_file
                )

        search_text = remove_diacritics(full_addr).lower()

        rows.append(
            (
                osm_id,
                full_addr,
                hn,
                st,
                ward,
                district,
                city,
                province_code_val,
                lat,
                lon,
                json.dumps(tags, ensure_ascii=False),
                search_text,
            )
        )

    if not rows:
        print(f"  [SKIP] No valid address rows in {filename} (skipped {skipped})")
        return 0

    cur = conn.cursor()
    total = len(rows)
    inserted = 0
    for i in range(0, total, batch_size):
        batch = rows[i : i + batch_size]
        execute_values(
            cur,
            """INSERT INTO osm_address
               (osm_id, display_name, housenumber, street,
                ward, district, city, province_code,
                latitude, longitude,
                tags, search_text)
            VALUES %s
            ON CONFLICT (osm_id) DO UPDATE SET
                display_name = EXCLUDED.display_name,
                housenumber = EXCLUDED.housenumber,
                street = EXCLUDED.street,
                ward = EXCLUDED.ward,
                district = EXCLUDED.district,
                city = EXCLUDED.city,
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                tags = EXCLUDED.tags,
                search_text = EXCLUDED.search_text,
                updated_at = NOW()
            """,
            batch,
            template="""(
                %s, %s, %s, %s,
                %s, %s, %s, %s::bigint,
                %s::double precision, %s::double precision,
                %s::jsonb, %s
            )""",
        )
        conn.commit()
        inserted += len(batch)
        print(f"    {inserted}/{total}", end="\r")

    cur.close()
    print(f"    Done: {inserted} rows (skipped {skipped} without coords/tags)")
    return inserted


def process_all(
    input_dir, db_url, batch_size, single_file=None, dry_run=False, boundary_file=None
):
    import psycopg2

    if not os.path.isdir(input_dir) and not single_file:
        print(f"Input directory not found: {input_dir}")
        return

    # Gather files
    if single_file:
        files = [single_file]
    else:
        files = sorted(
            [
                os.path.join(input_dir, f)
                for f in os.listdir(input_dir)
                if f.endswith(".json")
            ],
            key=lambda x: (
                int(os.path.basename(x).split("_")[0])
                if os.path.basename(x).split("_")[0].isdigit()
                else 0
            ),
        )

    if not files:
        print("No JSON files found")
        return

    print(f"Found {len(files)} JSON files to import")

    # Load boundaries if provided
    boundaries = None
    if boundary_file and os.path.isfile(boundary_file):
        boundaries = AdminBoundaries(boundary_file)
    elif boundary_file:
        print(f"  [WARN] Boundary file not found: {boundary_file}")

    if dry_run:
        total_est = 0
        for fp in files:
            with open(fp, "r", encoding="utf-8") as f:
                data = json.load(f)
            count = len(data.get("elements", []))
            total_est += count
            print(f"  {os.path.basename(fp)}: ~{count} elements")
        print(f"\nDry-run total: ~{total_est} elements would be imported")
        return

    conn = psycopg2.connect(db_url)
    try:
        total_all = 0
        for fp in files:
            fname = os.path.basename(fp)
            print(f"\n[{fname}]")
            count = process_file(fp, db_url, batch_size, conn, boundaries=boundaries)
            total_all += count
            time.sleep(0.5)

        print(f"\n{'=' * 50}")
        print(f"Total imported: {total_all} addresses from {len(files)} files")
    finally:
        conn.close()


def main():
    parser = argparse.ArgumentParser(
        description="Import OSM address JSON files into PostgreSQL"
    )
    parser.add_argument(
        "--db-url", default=DEFAULT_DB_URL, help="PostgreSQL connection URL"
    )
    parser.add_argument(
        "--input-dir", default=DEFAULT_INPUT_DIR, help="Directory containing JSON files"
    )
    parser.add_argument(
        "--batch-size", type=int, default=DEFAULT_BATCH_SIZE, help="Batch insert size"
    )
    parser.add_argument("--file", help="Single JSON file to import")
    parser.add_argument(
        "--dry-run", action="store_true", help="Count elements without importing"
    )
    parser.add_argument(
        "--boundary",
        default=None,
        help=f"Admin boundaries GeoJSON file for coordinate-based enrichment (default: {DEFAULT_BOUNDARY_FILE})",
    )
    parser.add_argument(
        "--build-boundaries",
        metavar="OUTPUT",
        nargs="?",
        const=DEFAULT_BOUNDARY_FILE,
        help="Download & build boundary GeoJSON from dvhcvn, optionally specify output path",
    )
    args = parser.parse_args()

    if args.build_boundaries:
        AdminBoundaries.build_geojson(args.build_boundaries)
        return

    boundary = args.boundary
    # Auto-detect default boundary file if no explicit path given and file exists
    if boundary is None and os.path.isfile(DEFAULT_BOUNDARY_FILE):
        boundary = DEFAULT_BOUNDARY_FILE
        print(f"Auto-detected boundary file: {boundary}")

    process_all(
        input_dir=args.input_dir,
        db_url=args.db_url,
        batch_size=args.batch_size,
        single_file=args.file,
        dry_run=args.dry_run,
        boundary_file=boundary,
    )


if __name__ == "__main__":
    main()
