import os
import xml.etree.ElementTree as ET
import urllib.request
from flask import Flask, render_template, jsonify

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
        )
        # Fetch XML with a 10s timeout
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
        
        root = ET.fromstring(xml_data)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry_node in root.findall('atom:entry', ns):
            title_node = entry_node.find('atom:title', ns)
            id_node = entry_node.find('atom:id', ns)
            updated_node = entry_node.find('atom:updated', ns)
            content_node = entry_node.find('atom:content', ns)
            
            # Find the main alternate HTML link
            link = ""
            for l in entry_node.findall('atom:link', ns):
                rel = l.attrib.get('rel')
                if rel == 'alternate' or not rel:
                    link = l.attrib.get('href', '')
                    break
            
            title = title_node.text if title_node is not None else ""
            entry_id = id_node.text if id_node is not None else ""
            updated = updated_node.text if updated_node is not None else ""
            content = content_node.text if content_node is not None else ""
            
            entries.append({
                'id': entry_id,
                'title': title,
                'updated': updated,
                'content': content,
                'link': link
            })
            
        return jsonify({
            'success': True,
            'entries': entries
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Using port 5001 since port 5000 is often in use by macOS AirPlay/Control Center
    app.run(debug=True, host='0.0.0.0', port=5001)
