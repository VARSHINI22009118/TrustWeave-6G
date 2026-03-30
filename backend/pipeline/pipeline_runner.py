# backend/pipeline/pipeline_runner.py
# Feeds the full feature matrix through the pipeline
# Processes records in batches with progress tracking

import pandas as pd
import time
from backend.pipeline.pipeline import TrustWeavePipeline
from backend.models.model_registry import registry
from backend.config.settings import FEATURES_DIR


class PipelineRunner:
    """
    Loads the feature matrix and feeds records
    through the TrustWeave pipeline in batches.
    Used for bulk processing and evaluation.
    """

    def __init__(self):
        self.pipeline = TrustWeavePipeline()

    def run_from_csv(self,
                     csv_path: str = None,
                     limit: int = None,
                     batch_size: int = 100) -> dict:
        """
        Loads feature matrix CSV and runs all records
        through the pipeline.

        Args:
            csv_path:   Path to feature matrix CSV
            limit:      Optional — only process first N records
            batch_size: Print progress every N records

        Returns:
            Summary dict with counts and timing
        """
        if csv_path is None:
            csv_path = FEATURES_DIR / "feature_matrix.csv"

        print("\n" + "="*50)
        print("PIPELINE RUNNER STARTING")
        print("="*50)

        # Load feature matrix
        print(f"Loading: {csv_path}")
        df = pd.read_csv(csv_path)

        if limit:
            df = df.head(limit)
            print(f"Limited to first {limit} records")

        total = len(df)
        print(f"Processing {total} records...\n")

        # Track results
        results = {
            'Allow': 0, 'Monitor': 0,
            'Restrict': 0, 'Block': 0
        }
        start_time = time.time()

        # Process each record
        for idx, row in df.iterrows():
            record = row.to_dict()

            result = self.pipeline.run_single(record)
            decision = result.get('decision', 'Unknown')

            if decision in results:
                results[decision] += 1

            # Print progress every batch_size records
            if (idx + 1) % batch_size == 0:
                elapsed = time.time() - start_time
                rate    = (idx + 1) / elapsed
                remaining = (total - idx - 1) / rate if rate > 0 else 0
                print(
                    f"Progress: {idx+1}/{total} | "
                    f"Speed: {rate:.0f} rec/s | "
                    f"ETA: {remaining:.0f}s"
                )

        # Final summary
        elapsed = time.time() - start_time
        stats   = self.pipeline.get_stats()

        summary = {
            'total_processed': stats['processed'],
            'errors':          stats['error_count'] if hasattr(
                                stats, 'error_count') else 0,
            'decisions':       results,
            'elapsed_seconds': round(elapsed, 2),
            'records_per_sec': round(total / elapsed, 1)
        }

        self._print_summary(summary)
        return summary

    def run_single_record(self, record: dict) -> dict:
        """
        Runs a single record through the pipeline.
        Used by the API for real-time processing.
        """
        return self.pipeline.run_single(record)

    def _print_summary(self, summary: dict):
        """Prints final processing summary."""
        print("\n" + "="*50)
        print("PIPELINE COMPLETE")
        print("="*50)
        print(f"Total Processed : {summary['total_processed']}")
        print(f"Time Taken      : {summary['elapsed_seconds']}s")
        print(f"Speed           : {summary['records_per_sec']} records/sec")
        print(f"\nDecision Breakdown:")
        for decision, count in summary['decisions'].items():
            total = summary['total_processed']
            pct   = (count/total*100) if total > 0 else 0
            bar   = "█" * int(pct / 2)
            print(f"  {decision:<10} {count:>6} ({pct:.1f}%) {bar}")


# Shared instance
runner = PipelineRunner()