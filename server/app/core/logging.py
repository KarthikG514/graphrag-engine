"""
Logging module for GraphRAG Engine.

This module configures structured logging using loguru.
"""

import sys
from loguru import logger
from .config import settings


def configure_logger():
    """
    Configure the application logger with structured logging.
    
    Sets up loguru with appropriate format, level, and handlers based on 
    the application settings.
    """
    # Remove default logger to avoid duplicate logs
    logger.remove()
    
    # Add console handler with colorized output
    logger.add(
        sys.stdout,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
        level=settings.log_level,
        colorize=True,
        backtrace=True,
        diagnose=True
    )
    
    # Add file handler for persistent logs
    logger.add(
        "logs/app_{time:YYYY-MM-DD}.log",
        rotation="00:00",  # New file at midnight
        retention="30 days",  # Keep logs for 30 days
        compression="zip",  # Compress old logs
        format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function}:{line} - {message}",
        level=settings.log_level,
        backtrace=True,
        diagnose=True
    )
    
    return logger


# Initialize the logger
app_logger = configure_logger()


def get_logger():
    """
    Get the configured application logger.
    
    Returns:
        Logger: The configured loguru logger instance
    """
    return app_logger